namespace Orders;

public static class Orders
{
    // Order status enumeration
    public enum OrderStatus
    {
        Placed = 0,
        Preparing = 1,
        OnTheWay = 2,
        Delivered = 3
    }

    // Order record with version tracking
    public record Order(
        string Id,
        OrderStatus Status,
        DateTime CreatedAt,
        int Version,
        DateTime UpdatedAt
    );

    // Response for status polling
    public record StatusResponse(
        string Status,
        int Version,
        DateTime UpdatedAt
    );

    // In-memory order store with optimistic concurrency
    private static readonly ConcurrentDictionary<string, Order> _orderStore = new();
    private static int _nextId = 1;

    // Create a new order
    public static async Task<Order> CreateOrder(HttpContext httpContext)
    {
        var requestId = httpContext.Request.Headers["X-Request-ID"].FirstOrDefault() ?? Guid.NewGuid().ToString();

        var order = new Order
        {
            Id = $"ORD-{_nextId:D4}",
            Status = OrderStatus.Placed,
            CreatedAt = DateTime.UtcNow,
            Version = 0,
            UpdatedAt = DateTime.UtcNow
        };

        _orderStore[order.Id] = order;
        return order;
    }

    // Get an order by ID
    public static async Task<Order?> GetOrderById(string id)
    {
        if (_orderStore.TryGetValue(id, out var order))
        {
            return order;
        }
        return null;
    }

    // Advance an order's status
    public static async Task<Order> AdvanceOrder(string id)
    {
        if (!_orderStore.ContainsKey(id))
        {
            throw new InvalidOperationException($"Order {id} not found");
        }

        var order = _orderStore[id];
        var currentStatus = order.Status;

        switch (currentStatus)
        {
            case OrderStatus.Placed:
                order.Status = OrderStatus.Preparing;
                break;
            case OrderStatus.Preparing:
                order.Status = OrderStatus.OnTheWay;
                break;
            case OrderStatus.OnTheWay:
                order.Status = OrderStatus.Delivered;
                break;
            case OrderStatus.Delivered:
                throw new InvalidOperationException("Order is already delivered and cannot be advanced further.");
            default:
                throw new InvalidOperationException($"Unknown status: {(int)currentStatus}");
        }

        order.Version++;
        order.UpdatedAt = DateTime.UtcNow;

        return order;
    }

    // Get current order status (for polling)
    public static async Task<StatusResponse> GetOrderStatus(string id, HttpContext httpContext)
    {
        if (!_orderStore.TryGetValue(id, out var order))
        {
            throw new InvalidOperationException($"Order {id} not found");
        }

        // Set ETag header based on version
        httpContext.Response.Headers.Append("ETag", $"\"{order.Version}\"");

        // Check If-None-Match header for conditional request
        var ifNoneMatch = httpContext.Request.Headers["If-None-Match"].FirstOrDefault();

        if (!string.IsNullOrEmpty(ifNoneMatch) &&
            ifNoneMatch.Trim('"') == order.Version.ToString())
        {
            // Return 304 Not Modified
            return null;
        }

        return new StatusResponse
        {
            Status = ((int)order.Status).ToString(),
            Version = order.Version,
            UpdatedAt = order.UpdatedAt
        };
    }

    // Log statistics about polling
    public static int PollStatistics => _orderStore.Count;
}
