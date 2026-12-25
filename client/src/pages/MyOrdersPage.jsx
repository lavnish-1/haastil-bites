import { Link, useLocation } from 'react-router-dom';
import OrderSlip from '../components/OrderSlip.jsx';
import { useOrders } from '../hooks/useOrders.js';

export default function MyOrdersPage() {
  const { orders, error } = useOrders('/orders/mine');
  const { state } = useLocation();

  return (
    <section>
      <h1>My orders</h1>
      {state?.justOrdered && (
        <p role="status" className="notice">
          Order placed. This page updates by itself as the kitchen works on it.
        </p>
      )}
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {!orders && !error && <p className="status">Loading your orders…</p>}
      {orders?.length === 0 && (
        <p>
          You haven’t ordered anything yet. <Link to="/">See the menu</Link>
        </p>
      )}
      <ul className="slips">
        {orders?.map((order) => (
          <OrderSlip key={order._id} order={order} />
        ))}
      </ul>
    </section>
  );
}
