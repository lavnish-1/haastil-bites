import { useState } from 'react';
import { api } from '../api.js';
import OrderSlip from '../components/OrderSlip.jsx';
import { useOrders } from '../hooks/useOrders.js';

const FILTERS = [
  { status: 'placed', label: 'New' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'delivered', label: 'Delivered' },
  { status: 'cancelled', label: 'Cancelled' },
  { status: '', label: 'All' },
];

export default function AdminOrdersPage() {
  const [filter, setFilter] = useState('placed');
  const { orders, error, reload } = useOrders(filter ? `/orders?status=${filter}` : '/orders');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  async function changeStatus(order, status) {
    setActionError('');
    setBusyId(order._id);
    try {
      await api.patch(`/orders/${order._id}/status`, { status });
    } catch (err) {
      setActionError(err.message);
    }
    await reload(); // after an error too, because someone else may have changed the order
    setBusyId(null);
  }

  function cancel(order) {
    if (window.confirm('Cancel this order? Its items go back into stock.')) {
      changeStatus(order, 'cancelled');
    }
  }

  return (
    <section>
      <h1>Kitchen</h1>
      <div className="filters" role="group" aria-label="Filter orders by status">
        {FILTERS.map(({ status, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={filter === status}
            onClick={() => setFilter(status)}
          >
            {label}
          </button>
        ))}
      </div>
      {(actionError || error) && (
        <p role="alert" className="alert">
          {actionError || error}
        </p>
      )}
      {!orders && !error && <p className="status">Loading orders…</p>}
      {orders?.length === 0 && <p>No orders here right now.</p>}
      <ul className="slips">
        {orders?.map((order) => {
          const busy = busyId === order._id;
          return (
            <OrderSlip key={order._id} order={order} showCustomer>
              {order.status === 'placed' && (
                <>
                  <button
                    type="button"
                    className="button"
                    disabled={busy}
                    onClick={() => changeStatus(order, 'preparing')}
                  >
                    Start preparing
                  </button>
                  <button
                    type="button"
                    className="button button-quiet"
                    disabled={busy}
                    onClick={() => cancel(order)}
                  >
                    Cancel order
                  </button>
                </>
              )}
              {order.status === 'preparing' && (
                <button
                  type="button"
                  className="button"
                  disabled={busy}
                  onClick={() => changeStatus(order, 'delivered')}
                >
                  Mark delivered
                </button>
              )}
            </OrderSlip>
          );
        })}
      </ul>
    </section>
  );
}
