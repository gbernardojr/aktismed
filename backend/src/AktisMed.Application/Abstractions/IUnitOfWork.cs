using System.Data.Common;

namespace AktisMed.Application.Abstractions;

public interface IUnitOfWork
{
    DbConnection Connection { get; }
    DbTransaction? Transaction { get; }

    Task ExecutarAsync(Func<Task> operacao);
    Task<T> ExecutarAsync<T>(Func<Task<T>> operacao);
}
