using Microsoft.AspNetCore.Http.HttpResults;
using OrderTracker.Contracts.Orders;
using OrderTracker.Interfaces.Orders;
using OrderTracker.Models.Orders;
using OrderTracker.Services.Orders;

namespace OrderTracker.Endpoints.Orders;

public static class OrderEndpoints
{
    public static IEndpointRouteBuilder MapOrderEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var orders = endpoints.MapGroup("/orders")
            .WithTags("Orders");

        orders.MapPost("/", CreateOrder)
            .AllowAnonymous()
            .WithName("CreateOrder")
            .WithSummary("Create an order")
            .WithDescription("Creates an order in the Placed state. Example response: { \"id\": \"ORD-0001\", \"status\": \"Placed\", \"version\": 0 }.")
            .Produces<Order>(StatusCodes.Status201Created);

        orders.MapGet("/{id}", GetOrder)
            .AllowAnonymous()
            .WithName("GetOrder")
            .WithSummary("Get the current order")
            .WithDescription("Returns the current order snapshot. Example ID: ORD-0001.")
            .Produces<Order>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound);

        orders.MapPost("/{id}/advance", AdvanceOrder)
            .AllowAnonymous()
            .WithName("AdvanceOrder")
            .WithSummary("Advance an order")
            .WithDescription("Moves the order to its next state and increments its version. Delivered orders remain Delivered. Example transition: Placed to Preparing.")
            .Produces<Order>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound);

        orders.MapGet("/{id}/status", GetOrderStatus)
            .AllowAnonymous()
            .WithName("PollOrderStatus")
            .WithSummary("Poll an order status")
            .WithDescription("Returns status and an ETag. Send that ETag in If-None-Match; an unchanged order returns 304 with no body. Example response: { \"id\": \"ORD-0001\", \"status\": \"Placed\", \"version\": 0 }.")
            .WithTags("Orders", "Short polling")
            .Produces<OrderStatusResponse>(StatusCodes.Status200OK)
            .Produces(StatusCodes.Status304NotModified)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return endpoints;
    }

    private static Created<Order> CreateOrder(IOrderStore store)
    {
        var order = store.Create();
        return TypedResults.Created($"/orders/{order.Id}", order);
    }

    private static Results<Ok<Order>, ProblemHttpResult> GetOrder(string id, IOrderStore store)
    {
        return store.TryGet(id, out var order)
            ? TypedResults.Ok(order)
            : TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Order not found",
                detail: $"No order with ID '{id}' exists.");
    }

    private static Results<Ok<Order>, ProblemHttpResult> AdvanceOrder(string id, IOrderStore store)
    {
        return store.TryAdvance(id, out var order)
            ? TypedResults.Ok(order)
            : TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Order not found",
                detail: $"No order with ID '{id}' exists.");
    }

    private static IResult GetOrderStatus(
        string id,
        HttpContext context,
        IOrderStore store,
        PollMetrics metrics,
        ILoggerFactory loggerFactory)
    {
        if (!store.TryGet(id, out var order) || order is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Order not found",
                detail: $"No order with ID '{id}' exists.");
        }

        var etag = $"\"{order.Version}\"";
        context.Response.Headers.ETag = etag;
        context.Response.Headers.CacheControl = "no-cache";

        var unchanged = context.Request.Headers.IfNoneMatch
            .Any(value => string.Equals(value, etag, StringComparison.Ordinal));

        metrics.Record(unchanged);
        loggerFactory.CreateLogger("OrderPolling").LogInformation(
            "Polled {OrderId}. Unchanged: {Unchanged}. Total polls: {TotalPolls}. Unchanged polls: {UnchangedPolls}.",
            order.Id,
            unchanged,
            metrics.Total,
            metrics.Unchanged);

        if (unchanged)
        {
            return Results.StatusCode(StatusCodes.Status304NotModified);
        }

        return TypedResults.Ok(new OrderStatusResponse(
            order.Id,
            order.Status,
            order.UpdatedAt,
            order.Version));
    }
}
