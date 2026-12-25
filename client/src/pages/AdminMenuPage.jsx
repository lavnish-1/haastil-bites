import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import Field from '../components/Field.jsx';

const EMPTY_ITEM = { name: '', category: 'maggi', price: '', stock: '' };

export default function AdminMenuPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api.get('/menu/all');
      setItems(data.items);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replaceItem = (updated) =>
    setItems((current) => current.map((item) => (item._id === updated._id ? updated : item)));

  return (
    <section>
      <h1>Edit menu</h1>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {!items && !error && <p className="status">Loading the menu…</p>}
      {items && (
        <>
          <ul className="admin-items">
            {items.map((item) => (
              <ItemRow key={item._id} item={item} onSaved={replaceItem} />
            ))}
          </ul>
          <AddItemForm onAdded={load} />
        </>
      )}
    </section>
  );
}

function ItemRow({ item, onSaved }) {
  const [price, setPrice] = useState(String(item.price));
  const [quantity, setQuantity] = useState('');
  const [error, setError] = useState('');

  async function save(call) {
    setError('');
    try {
      const data = await call();
      onSaved(data.item);
      return true;
    } catch (err) {
      setError(Object.values(err.errors)[0] ?? err.message);
      return false;
    }
  }

  function savePrice(event) {
    event.preventDefault();
    save(() => api.patch(`/menu/${item._id}`, { price: Number(price) }));
  }

  async function restock(event) {
    event.preventDefault();
    const saved = await save(() =>
      api.post(`/menu/${item._id}/restock`, { quantity: Number(quantity) }),
    );
    if (saved) setQuantity('');
  }

  const toggle = () =>
    save(() => api.patch(`/menu/${item._id}`, { isAvailable: !item.isAvailable }));

  return (
    <li className={item.isAvailable ? 'panel admin-item' : 'panel admin-item is-hidden'}>
      <div>
        <h2>{item.name}</h2>
        <p className="muted">
          {item.stock} in stock{!item.isAvailable && ' · hidden from students'}
        </p>
      </div>
      <form onSubmit={savePrice} noValidate className="inline-form">
        <Field
          label="Price (₹)"
          type="number"
          min="1"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
        <button
          type="submit"
          className="button button-quiet"
          disabled={price === '' || Number(price) === item.price}
        >
          Save
        </button>
      </form>
      <form onSubmit={restock} noValidate className="inline-form">
        <Field
          label="Add stock"
          type="number"
          min="1"
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
        />
        <button type="submit" className="button button-quiet" disabled={quantity === ''}>
          Add
        </button>
      </form>
      <button type="button" className="button button-quiet" onClick={toggle}>
        {item.isAvailable ? 'Hide' : 'Show'}
      </button>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
    </li>
  );
}

function AddItemForm({ onAdded }) {
  const [form, setForm] = useState(EMPTY_ITEM);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  // An empty box must not turn into 0, so the server can say that it is missing.
  const toNumber = (text) => (text === '' ? undefined : Number(text));

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setSending(true);
    try {
      await api.post('/menu', {
        ...form,
        price: toNumber(form.price),
        stock: toNumber(form.stock),
      });
      setForm(EMPTY_ITEM);
      await onAdded();
    } catch (err) {
      setError(err);
    }
    setSending(false);
  }

  return (
    <form onSubmit={submit} noValidate className="panel add-item">
      <h2>Add an item</h2>
      <div className="field-row">
        <Field
          label="Name"
          name="name"
          value={form.name}
          onChange={update}
          error={error?.errors.name}
        />
        <Field
          label="Category"
          name="category"
          value={form.category}
          onChange={update}
          error={error?.errors.category}
        >
          <option value="maggi">Maggi</option>
          <option value="snacks">Snacks</option>
          <option value="drinks">Drinks</option>
        </Field>
        <Field
          label="Price (₹)"
          name="price"
          type="number"
          min="1"
          value={form.price}
          onChange={update}
          error={error?.errors.price}
        />
        <Field
          label="Stock"
          name="stock"
          type="number"
          min="0"
          value={form.stock}
          onChange={update}
          error={error?.errors.stock}
        />
      </div>
      {error && (
        <p role="alert" className="alert">
          {error.message}
        </p>
      )}
      <button type="submit" className="button" disabled={sending}>
        {sending ? 'Adding…' : 'Add item'}
      </button>
    </form>
  );
}
