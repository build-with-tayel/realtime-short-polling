using OrderTracker.Models.Orders;

namespace OrderTracker.Contracts.Orders;

public sealed record OrderStatusResponse(
    string Id,
    OrderStatus Status,
    DateTimeOffset UpdatedAt,
    long Version);
