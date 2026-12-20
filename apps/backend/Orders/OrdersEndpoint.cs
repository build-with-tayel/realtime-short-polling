namespace Orders;

public static class OrderEndpoints
{
    public const string StatusesFile = "Statuses.json";

    // Register the order endpoints on a WebApplication
    public static RouteGroupBuilder MapOrderEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/orders");
        return group;
    }
}
