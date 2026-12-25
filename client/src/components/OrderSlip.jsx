const STATUS_LABELS = {
  placed: 'Placed',
  preparing: 'Preparing',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const timeFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

// One order, drawn like a kitchen slip. `children` holds the admin's buttons.
export default function OrderSlip({ order, showCustomer = false, children }) {
  return (
    <li className="slip">
      <div className="slip-head">
        <h2>#{order._id.slice(-5).toUpperCase()}</h2>
        <span className={`stamp stamp-${order.status}`}>{STATUS_LABELS[order.status]}</span>
      </div>
      <p className="slip-meta">
        {timeFormat.format(new Date(order.createdAt))}
        <br />
        {order.hostel}, room {order.room}
        {showCustomer && ` · ${order.user?.name ?? 'Deleted user'}`}
      </p>
      <ul className="slip-lines">
        {order.items.map((item) => (
          <li key={item.menuItem}>
            <span>
              {item.quantity} × {item.name}
            </span>
            <span>₹{item.price * item.quantity}</span>
          </li>
        ))}
      </ul>
      <p className="slip-total">
        <span>Total</span>
        <span>₹{order.total}</span>
      </p>
      {children && <div className="slip-actions">{children}</div>}
    </li>
  );
}
