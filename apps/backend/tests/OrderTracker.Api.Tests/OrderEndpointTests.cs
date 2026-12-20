using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using OrderTracker.Models.Orders;

namespace OrderTracker.Api.Tests;

public sealed class OrderEndpointTests : IClassFixture<OrderApiFactory>
{
    private static readonly JsonSerializerOptions JsonOptions = CreateJsonOptions();
    private readonly HttpClient _client;

    public OrderEndpointTests(OrderApiFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task Matching_etag_returns_empty_304_response()
    {
        var createResponse = await _client.PostAsync("/orders", null);
        var order = await createResponse.Content.ReadFromJsonAsync<Order>(JsonOptions);
        Assert.NotNull(order);

        var firstPoll = await _client.GetAsync($"/orders/{order.Id}/status");
        var etag = firstPoll.Headers.ETag;

        Assert.Equal(HttpStatusCode.OK, firstPoll.StatusCode);
        Assert.NotNull(etag);

        using var conditionalRequest = new HttpRequestMessage(
            HttpMethod.Get,
            $"/orders/{order.Id}/status");
        conditionalRequest.Headers.IfNoneMatch.Add(etag);

        var secondPoll = await _client.SendAsync(conditionalRequest);

        Assert.Equal(HttpStatusCode.NotModified, secondPoll.StatusCode);
        Assert.Empty(await secondPoll.Content.ReadAsByteArrayAsync());
    }

    [Fact]
    public async Task OpenApi_and_Swagger_are_available_in_development()
    {
        var document = await _client.GetAsync("/openapi/v1.json");
        var swagger = await _client.GetAsync("/swagger/index.html");

        Assert.Equal(HttpStatusCode.OK, document.StatusCode);
        Assert.Equal(HttpStatusCode.OK, swagger.StatusCode);

        var openApi = JsonNode.Parse(await document.Content.ReadAsStringAsync());
        Assert.NotNull(openApi?["components"]?["schemas"]?["Order"]?["examples"]?[0]);
        Assert.NotNull(openApi?["components"]?["schemas"]?["OrderStatusResponse"]?["examples"]?[0]);
    }

    [Fact]
    public async Task Swagger_is_available_in_staging_and_hidden_in_production()
    {
        using var stagingFactory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder => builder.UseEnvironment("Staging"));
        using var productionFactory = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(builder => builder.UseEnvironment("Production"));

        var stagingResponse = await stagingFactory.CreateClient().GetAsync("/swagger/index.html");
        var productionResponse = await productionFactory.CreateClient().GetAsync("/swagger/index.html");

        Assert.Equal(HttpStatusCode.OK, stagingResponse.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, productionResponse.StatusCode);
    }

    private static JsonSerializerOptions CreateJsonOptions()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        options.Converters.Add(new JsonStringEnumConverter());
        return options;
    }
}

public sealed class OrderApiFactory : WebApplicationFactory<Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
    }
}
