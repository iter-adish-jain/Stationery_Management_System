import React, { useState, useEffect } from 'react';
import { getInventory, addInventoryItem, updateInventoryItem, deleteInventoryItem } from '../api/inventory';
import { useAuth } from '../app/AuthContext';
import { logAuditAction } from '../utils/auditLogger';
import { 
  Plus, 
  Edit, 
  Trash2, 
  AlertTriangle, 
  ChevronLeft, 
  ChevronRight, 
  X,
  Sparkles
} from 'lucide-react';

const CATEGORIES = ['PAPER', 'PEN', 'PENCIL', 'NOTEBOOK', 'FILE', 'MARKER', 'OTHER'];

const InventoryList = () => {
  const { user } = useAuth();
  // Inventory state
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [sortBy, setSortBy] = useState('name');
  const [direction, setDirection] = useState('asc');
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null); // Null for Add, StationeryItem object for Edit
  const [formData, setFormData] = useState({
    name: '',
    category: 'PAPER',
    unit: '',
    availableQuantity: 0,
    minimumQuantity: 0,
  });
  const [formError, setFormError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const data = await getInventory(page, size, sortBy, direction);
      setItems(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch inventory. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [page, sortBy, direction]);

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        await deleteInventoryItem(id);
        logAuditAction(
          'Inventory item deleted',
          `Deleted stationery item "${name}" (ID: #${id})`,
          user?.email,
          id
        );
        alert('Item deleted successfully.');
        // If we deleted the last item on the current page, go to previous page
        if (items.length === 1 && page > 0) {
          setPage(page - 1);
        } else {
          fetchInventory();
        }
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete item.');
      }
    }
  };

  const openAddModal = () => {
    setEditItem(null);
    setFormData({
      name: '',
      category: 'PAPER',
      unit: '',
      availableQuantity: 0,
      minimumQuantity: 0,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      category: item.category,
      unit: item.unit,
      availableQuantity: item.availableQuantity,
      minimumQuantity: item.minimumQuantity,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'availableQuantity' || name === 'minimumQuantity' ? parseInt(value) || 0 : value,
    }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    // Validadions
    if (!formData.name.trim()) {
      setFormError('Item name is required');
      return;
    }
    if (!formData.category) {
      setFormError('Category is required');
      return;
    }
    if (!formData.unit.trim()) {
      setFormError('Unit (e.g. Box, Piece) is required');
      return;
    }
    if (formData.availableQuantity < 0) {
      setFormError('Available quantity cannot be negative');
      return;
    }
    if (formData.minimumQuantity < 0) {
      setFormError('Minimum quantity cannot be negative');
      return;
    }

    setSubmitLoading(true);
    try {
      if (editItem) {
        // Edit Item
        const updated = await updateInventoryItem(editItem.id, formData);
        logAuditAction(
          'Inventory item updated',
          `Updated stationery item "${updated.name}" (Quantity: ${updated.availableQuantity}, Min Threshold: ${updated.minimumQuantity})`,
          user?.email,
          updated.id
        );
      } else {
        // Add Item
        const added = await addInventoryItem(formData);
        logAuditAction(
          'Inventory item added',
          `Added new stationery item "${added.name}" with initial quantity of ${added.availableQuantity} ${added.unit}(s)`,
          user?.email,
          added.id
        );
      }
      setIsModalOpen(false);
      fetchInventory();
    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.message || err.response?.data || 'Failed to save stationery item.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setDirection(direction === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setDirection('asc');
    }
    setPage(0); // Reset to first page when sorting changes
  };

  return (
    <div className="main-content">
      <div className="dashboard-title">
        <div>
          <h1>Stationery Inventory</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Add, edit, or delete items and monitor low stock warnings</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          <span>Add Stationery Item</span>
        </button>
      </div>

      {error && (
        <div className="alert alert-danger">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Filter / Sort Controls */}
      <div className="filter-row card" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem' }}>
        <div className="filter-group">
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Sort By:</span>
          <button 
            className={`btn btn-sm ${sortBy === 'name' ? 'btn-primary' : 'btn-secondary'}`} 
            onClick={() => toggleSort('name')}
          >
            Name {sortBy === 'name' && (direction === 'asc' ? '▲' : '▼')}
          </button>
          <button 
            className={`btn btn-sm ${sortBy === 'category' ? 'btn-primary' : 'btn-secondary'}`} 
            onClick={() => toggleSort('category')}
          >
            Category {sortBy === 'category' && (direction === 'asc' ? '▲' : '▼')}
          </button>
          <button 
            className={`btn btn-sm ${sortBy === 'availableQuantity' ? 'btn-primary' : 'btn-secondary'}`} 
            onClick={() => toggleSort('availableQuantity')}
          >
            Quantity {sortBy === 'availableQuantity' && (direction === 'asc' ? '▲' : '▼')}
          </button>
        </div>
        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Total Items: <strong style={{ color: '#fff' }}>{totalElements}</strong>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading stationery catalog...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <AlertTriangle size={48} />
          <h3>No items in inventory</h3>
          <p>Click "Add Stationery Item" to insert new products into the system catalog.</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Unit</th>
                  <th>Available Qty</th>
                  <th>Min Qty Threshold</th>
                  <th>Status Warning</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isLowStock = item.availableQuantity <= item.minimumQuantity;
                  return (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td style={{ fontWeight: '600', color: '#fff' }}>{item.name}</td>
                      <td>
                        <span className="badge-category">{item.category}</span>
                      </td>
                      <td>{item.unit}</td>
                      <td style={{ fontWeight: '600', color: isLowStock ? 'var(--danger)' : '#fff' }}>
                        {item.availableQuantity}
                      </td>
                      <td>{item.minimumQuantity}</td>
                      <td>
                        {isLowStock ? (
                          <span className="badge badge-low-stock">Low Stock</span>
                        ) : (
                          <span className="badge badge-in-stock">In Stock</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                          <button 
                            className="btn btn-secondary btn-sm" 
                            style={{ padding: '0.35rem 0.6rem' }}
                            onClick={() => openEditModal(item)}
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            className="btn btn-danger btn-sm" 
                            style={{ padding: '0.35rem 0.6rem' }}
                            onClick={() => handleDelete(item.id, item.name)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="pagination">
            <div className="pagination-info">
              Showing Page <strong style={{ color: '#fff' }}>{page + 1}</strong> of <strong style={{ color: '#fff' }}>{totalPages || 1}</strong>
            </div>
            <div className="pagination-actions">
              <button 
                className="btn btn-secondary btn-sm" 
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                <ChevronLeft size={16} />
                <span>Prev</span>
              </button>
              <button 
                className="btn btn-secondary btn-sm" 
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
              >
                <span>Next</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editItem ? 'Edit Stationery Item' : 'Add New Stationery Item'}</h3>
              <button className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              <div className="modal-body">
                {formError && (
                  <div className="alert alert-danger" style={{ padding: '0.75rem', marginBottom: '1rem' }}>
                    <AlertTriangle size={16} />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="itemName">Item Name</label>
                  <input
                    id="itemName"
                    name="name"
                    type="text"
                    className="form-control"
                    placeholder="e.g. A4 Copy Paper"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="itemCategory">Category</label>
                  <select
                    id="itemCategory"
                    name="category"
                    className="form-control"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="itemUnit">Unit</label>
                  <input
                    id="itemUnit"
                    name="unit"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Box, Ream, Pack"
                    value={formData.unit}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="availableQuantity">Available Quantity</label>
                    <input
                      id="availableQuantity"
                      name="availableQuantity"
                      type="number"
                      min="0"
                      className="form-control"
                      value={formData.availableQuantity}
                      onChange={handleInputChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="minimumQuantity">Min Qty Threshold</label>
                    <input
                      id="minimumQuantity"
                      name="minimumQuantity"
                      type="number"
                      min="0"
                      className="form-control"
                      value={formData.minimumQuantity}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)} disabled={submitLoading}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitLoading}>
                  <Sparkles size={16} />
                  <span>{submitLoading ? 'Saving...' : 'Save Item'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryList;
