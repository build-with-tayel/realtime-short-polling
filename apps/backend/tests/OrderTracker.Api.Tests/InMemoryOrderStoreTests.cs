using OrderTracker.Models.Orders;
using OrderTracker.Services.Orders;

namespace OrderTracker.Api.Tests;

public sealed class InMemoryOrderStoreTests
{
    [Fact]
    public void Advance_moves_placed_order_to_preparing()
    {
        var store = new InMemoryOrderStore();
        var created = store.Create();

        var found = store.TryAdvance(created.Id, out var advanced);

        Assert.True(found);
        Assert.NotNull(advanced);
        Assert.Equal(OrderStatus.Preparing, advanced.Status);
        Assert.Equal(1, advanced.Version);
    }

    [Fact]
    public void Advance_keeps_delivered_order_unchanged()
    {
        var store = new InMemoryOrderStore();
        var order = store.Create();

        store.TryAdvance(order.Id, out _);
        store.TryAdvance(order.Id, out _);
        store.TryAdvance(order.Id, out var delivered);
        store.TryAdvance(order.Id, out var unchanged);

        Assert.NotNull(delivered);
        Assert.NotNull(unchanged);
        Assert.Equal(OrderStatus.Delivered, unchanged.Status);
        Assert.Equal(delivered.Version, unchanged.Version);
        Assert.Equal(delivered.UpdatedAt, unchanged.UpdatedAt);
    }
}
