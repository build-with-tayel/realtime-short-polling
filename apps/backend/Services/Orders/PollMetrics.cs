namespace OrderTracker.Services.Orders;

public sealed class PollMetrics
{
    private long _total;
    private long _unchanged;

    public long Total => Interlocked.Read(ref _total);

    public long Unchanged => Interlocked.Read(ref _unchanged);

    public void Record(bool unchanged)
    {
        Interlocked.Increment(ref _total);
        if (unchanged)
        {
            Interlocked.Increment(ref _unchanged);
        }
    }
}
