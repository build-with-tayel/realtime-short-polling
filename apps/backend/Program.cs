var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // Map OpenAPI JSON at /openapi/v1.json
    app.MapGet("/openapi/v1.json", () => Results.Json(new { openapi = "3.0.3" }));
}

app.MapGet("/health", () =>
{
    return Results.Ok("Healthy");
});

app.Run();
