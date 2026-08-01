import { useState, useEffect, useRef } from 'react';
import api from '../../api/client';
import { Users, Plus, Edit2, Trash2, X, Search } from 'lucide-react';
import type { Parent, Student } from '../../types';

interface FormData {
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  childrenIds: string[];
}

const emptyForm: FormData = {
  firstName: '',
  lastName: '',
  phone: '',
  address: '',
  childrenIds: [],
};

export default function Parents() {
  const [parents, setParents] = useState<Parent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Parent | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const fetchParents = async () => {
    try {
      const res = await api.get('/parents');
      setParents(res.data.parents || []);
    } catch {
      setError('Failed to load parents');
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/students');
      setStudents(res.data.students || []);
    } catch { /* students fetch failed silently */ }
  };

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchParents(), fetchStudents()]);
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (parent: Parent) => {
    setEditing(parent);
    const userObj = parent.userId && typeof parent.userId === 'object' ? parent.userId : null;
    const childrenIds: string[] = [];
    if (parent.children) {
      parent.children.forEach((c: Student) => {
        if (c && typeof c === 'object') childrenIds.push(c.id);
      });
    }
    setForm({
      firstName: userObj?.firstName || '',
      lastName: userObj?.lastName || '',
      phone: parent.phone || '',
      address: parent.address || '',
      childrenIds,
    });
    setShowForm(true);
  };

  const filteredStudents = students.filter((s) => {
    if (form.childrenIds.includes(s.id)) return false;
    const name = s.userId && typeof s.userId === 'object'
      ? `${s.userId.firstName} ${s.userId.lastName}`.toLowerCase()
      : '';
    return name.includes(searchTerm.toLowerCase());
  });

  const addChild = (student: Student) => {
    if (form.childrenIds.length >= 2) return;
    setForm({ ...form, childrenIds: [...form.childrenIds, student.id] });
    setSearchTerm('');
    setShowDropdown(false);
  };

  const removeChild = (id: string) => {
    setForm({ ...form, childrenIds: form.childrenIds.filter((cid) => cid !== id) });
  };

  const getStudentName = (id: string) => {
    const s = students.find((st) => st.id === id);
    if (!s) return id;
    return s.userId && typeof s.userId === 'object'
      ? `${s.userId.firstName} ${s.userId.lastName}`
      : id;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.childrenIds.length < 1 || form.childrenIds.length > 2) {
      setError('A parent must have 1 or 2 children');
      return;
    }
    try {
      const payload: Record<string, unknown> = {
        phone: form.phone || undefined,
        address: form.address || undefined,
        childrenIds: form.childrenIds,
      };
      if (editing) {
        payload.firstName = form.firstName || undefined;
        payload.lastName = form.lastName || undefined;
        await api.put(`/parents/${editing.id}`, payload);
      } else {
        payload.firstName = form.firstName;
        payload.lastName = form.lastName;
        await api.post('/parents', payload);
      }
      await fetchParents();
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
    } catch {
      setError(editing ? 'Failed to update parent' : 'Failed to create parent');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this parent?')) return;
    try {
      await api.delete(`/parents/${id}`);
      setParents((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError('Failed to delete parent');
    }
  };

  if (loading) return <div className="p-6 text-slate-500">Loading parents...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-slate-900">Parents</h1>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
          <Plus size={18} />
          Add Parent
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">{editing ? 'Edit Parent' : 'Add Parent'}</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                  <input type="text" required value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                  <input type="text" required value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input type="text" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <input type="text" value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div ref={searchRef} className="relative">
                <label className="block text-sm font-medium text-slate-700 mb-1">Children (1 or 2 required)</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {form.childrenIds.map((id) => (
                    <span key={id} className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
                      {getStudentName(id)}
                      <button type="button" onClick={() => removeChild(id)} className="hover:text-indigo-900">
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" placeholder="Search for a student..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setShowDropdown(true); }}
                    onFocus={() => setShowDropdown(true)}
                    className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                {showDropdown && searchTerm && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-40 overflow-y-auto">
                    {filteredStudents.length === 0 ? (
                      <div className="px-3 py-2 text-sm text-slate-400">No students found</div>
                    ) : (
                      filteredStudents.map((s) => (
                        <button type="button" key={s.id}
                          onClick={() => addChild(s)}
                          disabled={form.childrenIds.length >= 2}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-indigo-50 disabled:opacity-50 disabled:cursor-not-allowed">
                          {s.userId && typeof s.userId === 'object'
                            ? `${s.userId.firstName} ${s.userId.lastName}`
                            : s.id}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setEditing(null); }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
                <button type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
                  {editing ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Name</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Phone</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Children</th>
                <th className="text-left p-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {parents.map((parent) => (
                <tr key={parent.id} className="hover:bg-slate-50">
                  <td className="p-4 text-sm font-medium text-slate-900">
                    {parent.userId && typeof parent.userId === 'object' ? `${parent.userId.firstName} ${parent.userId.lastName}` : '-'}
                  </td>
                  <td className="p-4 text-sm text-slate-600">{parent.phone || '-'}</td>
                  <td className="p-4 text-sm text-slate-600">
                    {parent.children && parent.children.length > 0
                      ? parent.children.map((c: Student) => {
                          const name = c.userId && typeof c.userId === 'object'
                            ? `${c.userId.firstName} ${c.userId.lastName}`
                            : c.id;
                          return name;
                        }).join(', ')
                      : '-'}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <button onClick={() => openEdit(parent)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 transition-colors">
                        <Edit2 size={16} /> Edit
                      </button>
                      <button onClick={() => handleDelete(parent.id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800 transition-colors">
                        <Trash2 size={16} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {parents.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-sm text-slate-500">No parents found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
