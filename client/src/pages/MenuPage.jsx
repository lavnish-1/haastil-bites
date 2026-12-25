import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Field from '../components/Field.jsx';

const CATEGORIES = [
  { id: 'maggi', title: 'Maggi' },
  { id: 'snacks', title: 'Snacks' },
  { id: 'drinks', title: 'Drinks' },
];
const HOSTELS = ['GH-1', 'GH-11', 'GH-12'];
const MAX_PER_ITEM = 20; // the server has the same limit

export default function MenuPage({ cart, setCart }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [delivery, setDelivery] = useState({ hostel: '', room: '' });
  const [orderError, setOrderError] = useState(null);
  const [sending, setSending] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      const data = await api.get('/menu');
      setItems(data.items);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  if (loadError) {
    return (
      <div className="status">
        <p role="alert">{loadError}</p>
        <button type="button" className="button" onClick={loadMenu}>
          Try again
        </button>
      </div>
    );
  }
  if (!items) return <p className="status">Loading the menu…</p>;

  const limitFor = (item) => Math.min(item.stock, MAX_PER_ITEM);
  // Never more than what is left, even if the stock dropped after it was added.
  const quantityOf = (item) => Math.min(cart[item._id] ?? 0, limitFor(item));

  const lines = items.filter((item) => quantityOf(item) > 0);
  // Only a preview. The server works out the real total from its own prices.
  const total = lines.reduce((sum, item) => sum + item.price * quantityOf(item), 0);

  const setQuantity = (item, quantity) => setCart({ ...cart, [item._id]: quantity });
  const updateDelivery = (event) =>
    setDelivery({ ...delivery, [event.target.name]: event.target.value });

  async function placeOrder(event) {
    event.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: '/' } });
      return;
    }

    setOrderError(null);
    setSending(true);
    try {
      await api.post('/orders', {
        items: lines.map((item) => ({ menuItemId: item._id, quantity: quantityOf(item) })),
        ...delivery,
      });
      setCart({});
      navigate('/orders', { state: { justOrdered: true } });
    } catch (err) {
      setOrderError(err);
      setSending(false);
      // Someone else may have bought the last one, so show the latest stock.
      if (err.status === 409) loadMenu();
    }
  }

  return (
    <div className="menu-layout">
      <section className="board" aria-labelledby="menu-title">
        <h1 id="menu-title">Raat ki bhuukh ka ilaaz</h1>
        {items.length === 0 && <p>The kitchen has nothing on the menu right now.</p>}
        {CATEGORIES.map(({ id, title }) => {
          const group = items.filter((item) => item.category === id);
          if (group.length === 0) return null;
          return (
            <div key={id} className="board-group">
              <h2>{title}</h2>
              <ul>
                {group.map((item) => (
                  <MenuRow
                    key={item._id}
                    item={item}
                    quantity={quantityOf(item)}
                    limit={limitFor(item)}
                    onChange={(quantity) => setQuantity(item, quantity)}
                  />
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      <form className="panel cart" onSubmit={placeOrder} noValidate>
        <h2>Your order</h2>
        {lines.length === 0 ? (
          <p className="muted">Add something from the menu to start.</p>
        ) : (
          <>
            <ul className="slip-lines">
              {lines.map((item) => (
                <li key={item._id}>
                  <span>
                    {quantityOf(item)} × {item.name}
                  </span>
                  <span>₹{item.price * quantityOf(item)}</span>
                </li>
              ))}
            </ul>
            <p className="slip-total">
              <span>Total</span>
              <span>₹{total}</span>
            </p>
            {user && (
              <div className="field-row">
                <Field
                  label="Hostel"
                  name="hostel"
                  value={delivery.hostel}
                  onChange={updateDelivery}
                  error={orderError?.errors.hostel && 'Choose your hostel'}
                >
                  <option value="">Choose</option>
                  {HOSTELS.map((hostel) => (
                    <option key={hostel}>{hostel}</option>
                  ))}
                </Field>
                <Field
                  label="Room"
                  name="room"
                  maxLength={10}
                  value={delivery.room}
                  onChange={updateDelivery}
                  error={orderError?.errors.room}
                />
              </div>
            )}
          </>
        )}
        {orderError && (
          <p role="alert" className="alert">
            {orderError.message}
            {orderError.status === 409 && '. Your order now shows what is left.'}
          </p>
        )}
        {lines.length > 0 && (
          <button type="submit" className="button" disabled={sending}>
            {sending ? 'Placing order…' : user ? 'Place order' : 'Log in to order'}
          </button>
        )}
      </form>
    </div>
  );
}

function MenuRow({ item, quantity, limit, onChange }) {
  const soldOut = item.stock === 0;

  return (
    <li className={soldOut ? 'board-row sold-out' : 'board-row'}>
      <div className="board-name">
        <span>{item.name}</span>
        {item.description && <small>{item.description}</small>}
        {!soldOut && item.stock <= 5 && <small className="low">Only {item.stock} left</small>}
      </div>
      <span className="leader" aria-hidden="true" />
      <span className="board-price">₹{item.price}</span>
      {soldOut ? (
        <span className="sold-out-label">Sold out</span>
      ) : (
        <div className="stepper">
          <button
            type="button"
            aria-label={`Remove one ${item.name}`}
            disabled={quantity === 0}
            onClick={() => onChange(quantity - 1)}
          >
            −
          </button>
          <output aria-label={`${item.name} quantity`}>{quantity}</output>
          <button
            type="button"
            aria-label={`Add one ${item.name}`}
            disabled={quantity >= limit}
            onClick={() => onChange(quantity + 1)}
          >
            +
          </button>
        </div>
      )}
    </li>
  );
}
