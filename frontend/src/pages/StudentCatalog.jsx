import React, { useState, useEffect } from 'react';
import { getInventory } from '../api/inventory';
import { createStationeryRequest } from '../api/request';
import { useAuth } from '../app/AuthContext';
import { 
  ShoppingBag, 
  ShoppingCart, 
  Trash2, 
  CheckCircle, 
  AlertTriangle, 
  ChevronLeft, 
  ChevronRight,
  Send,
  Plus,
  Minus
} from 'lucide-react';

const CATEGORIES = ['ALL', 'PAPER', 'PEN', 'PENCIL', 'NOTEBOOK', 'FILE', 'MARKER', 'OTHER'];

const StudentCatalog = () => {
  const { user } = useAuth();
  
  // Catalog State
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [sortBy] = useState('name');
  const [direction] = useState('asc');
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');

  // Request Cart State (Multiple Items)
  const [cart, setCart] = useState([]); // Array of { id, name, unit, quantity, availableQuantity }
  const [requestSuccess, setRequestSuccess] = useState('');
  const [requestError, setRequestError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const data = await getInventory(page, size, sortBy, direction);
      let list = data.content || [];
      
      // Since backend doesn't filter categories directly in the controller, we filter in the frontend if needed
      // (or we can just display the catalog, and do frontend category filtering or pagination filter)
      if (filterCategory !== 'ALL') {
        list = list.filter(item => item.category === filterCategory);
      }
      
      setItems(list);
      setTotalPages(data.totalPages || 1);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch the stationery catalog. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, [page, filterCategory]);

  const addToCart = (item, qty) => {
    setRequestSuccess('');
    setRequestError('');

    if (qty <= 0) return;
    if (qty > item.availableQuantity) {
      alert(`Only ${item.availableQuantity} ${item.unit}s are available in stock.`);
      return;
    }

    setCart((prevCart) => {
      const existing = prevCart.find((c) => c.id === item.id);
      if (existing) {
        // Limit to available quantity
        const newQty = Math.min(item.availableQuantity, existing.quantity + qty);
        return prevCart.map((c) => (c.id === item.id ? { ...c, quantity: newQty } : c));
      } else {
        return [...prevCart, { 
          id: item.id, 
          name: item.name, 
          unit: item.unit, 
          quantity: qty, 
          availableQuantity: item.availableQuantity 
        }];
      }
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => prev.filter((c) => c.id !== itemId));
  };

  const updateCartQty = (itemId, newQty) => {
    setCart((prev) => 
      prev.map((c) => {
        if (c.id === itemId) {
          const clampedQty = Math.max(1, Math.min(c.availableQuantity, newQty));
          return { ...c, quantity: clampedQty };
        }
        return c;
      })
    );
  };

  const handleSubmitRequest = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    setRequestError('');
    setRequestSuccess('');

    try {
      // Map cart items to DTO structure: { itemId, quantity }
      const itemsToRequest = cart.map((c) => ({
        itemId: c.id,
        quantity: c.quantity,
      }));

      // Call API — backend returns the single created StationeryRequest object
      const createdRequest = await createStationeryRequest(user.userId, itemsToRequest);

      setRequestSuccess(`Request #${createdRequest.id} submitted successfully! Pending administrator approval.`);
      setCart([]); // Clear cart
      fetchCatalog(); // Refresh catalog stock levels
    } catch (err) {
      console.error(err);
      setRequestError(err.response?.data?.message || err.response?.data || 'Failed to submit stationery request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>Stationery Catalog</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Browse catalog, select items, and submit requests</p>
        </div>
      </div>

      {requestSuccess && (
        <div className="alert alert-success">
          <CheckCircle size={18} />
          <span>{requestSuccess}</span>
        </div>
      )}

      {requestError && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{requestError}</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem', alignItems: 'start' }}>
        {/* Left Column: Catalog Items */}
        <div>
          {/* Filters */}
          <div className="filter-row card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
            <div className="filter-group">
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Category Filter:</span>
              <select
                className="form-control"
                style={{ width: '150px', padding: '0.4rem 0.75rem' }}
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setPage(0);
                }}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Loading stationery items...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={48} />
              <h3>No items available</h3>
              <p>There are no items matching this category, or the inventory is currently empty.</p>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '1.25rem' }}>
                {items.map((item) => {
                  const outOfStock = item.availableQuantity <= 0;
                  return (
                    <div key={item.id} className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                        <span className="badge-category">{item.category}</span>
                        {outOfStock ? (
                          <span className="badge badge-rejected" style={{ fontSize: '0.65rem' }}>Out of Stock</span>
                        ) : (
                          <span className="badge badge-approved" style={{ fontSize: '0.65rem' }}>Available</span>
                        )}
                      </div>

                      <h3 style={{ fontSize: '1.1rem', margin: '0.5rem 0', color: '#fff', textAlign: 'left' }}>
                        {item.name}
                      </h3>
                      
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'left', marginBottom: '1rem' }}>
                        Unit: {item.unit}
                      </p>

                      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem' }}>
                          <span>In Stock:</span>
                          <strong style={{ color: outOfStock ? 'var(--danger)' : '#fff' }}>
                            {item.availableQuantity}
                          </strong>
                        </div>

                        <button 
                          className="btn btn-primary btn-sm"
                          style={{ width: '100%', marginTop: '0.5rem' }}
                          onClick={() => addToCart(item, 1)}
                          disabled={outOfStock}
                        >
                          <Plus size={14} />
                          <span>Add to Request</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="pagination">
                <div className="pagination-info">
                  Page {page + 1} of {totalPages}
                </div>
                <div className="pagination-actions">
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page >= totalPages - 1}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right Column: Request Cart Tray */}
        <div className="card" style={{ border: '1px solid var(--primary-border)', position: 'sticky', top: '100px' }}>
          <div className="card-title" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShoppingCart size={20} style={{ color: 'var(--primary)' }} />
              <h3>Request Cart</h3>
            </div>
            <span className="cart-badge">{cart.length}</span>
          </div>

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
              <ShoppingCart size={36} style={{ margin: '0 auto 1rem', display: 'block', color: 'var(--text-muted)' }} />
              <p>Your request list is empty. Add stationery items from the catalog catalog.</p>
            </div>
          ) : (
            <div style={{ marginTop: '1rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '350px', overflowY: 'auto', paddingRight: '0.25rem' }}>
                {cart.map((item) => (
                  <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <span style={{ fontWeight: '600', color: '#fff', fontSize: '0.9rem' }}>{item.name}</span>
                      <button 
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                        onClick={() => removeFromCart(item.id)}
                      >
                        <Trash2 size={14} className="hover:text-red-500" />
                      </button>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Unit: {item.unit}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '2px 6px', borderRadius: '4px' }}
                          onClick={() => updateCartQty(item.id, item.quantity - 1)}
                        >
                          <Minus size={10} />
                        </button>
                        <span style={{ fontWeight: 'bold', fontSize: '0.9rem', minWidth: '20px', textAlign: 'center' }}>
                          {item.quantity}
                        </span>
                        <button 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '2px 6px', borderRadius: '4px' }}
                          onClick={() => updateCartQty(item.id, item.quantity + 1)}
                        >
                          <Plus size={10} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%' }}
                  onClick={handleSubmitRequest}
                  disabled={submitting}
                >
                  <Send size={16} />
                  <span>{submitting ? 'Submitting Request...' : 'Submit Bulk Request'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentCatalog;
