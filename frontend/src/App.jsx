import { useState, useContext, createContext, useEffect } from "react";

const API = "http://localhost:5000/api";

const apiCall = async (endpoint, method = "GET", body = null, token = null) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
};

const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));

  const login = (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setToken(token);
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ token, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

const RegisterPage = ({ onSwitch }) => {
  const { login } = useAuth();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await apiCall("/auth/register", "POST", form);
      login(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.authContainer}>
      <div style={styles.authCard}>
        <div style={styles.authHeader}>
          <div style={styles.logo}>✓</div>
          <h1 style={styles.authTitle}>Create Account</h1>
          <p style={styles.authSubtitle}>Start managing your tasks</p>
        </div>
        {error && <div style={styles.errorBox}>{error}</div>}
        <input style={styles.input} placeholder="Username" value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <input style={styles.input} placeholder="Email" type="email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input style={styles.input} placeholder="Password" type="password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
          onClick={handleSubmit} disabled={loading}>
          {loading ? "Creating account..." : "Sign Up"}
        </button>
        <p style={styles.switchText}>
          Already have an account?{" "}
          <span style={styles.switchLink} onClick={onSwitch}>Sign In</span>
        </p>
      </div>
    </div>
  );
};

const LoginPage = ({ onSwitch }) => {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await apiCall("/auth/login", "POST", form);
      login(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.authContainer}>
      <div style={styles.authCard}>
        <div style={styles.authHeader}>
          <div style={styles.logo}>✓</div>
          <h1 style={styles.authTitle}>Welcome Back</h1>
          <p style={styles.authSubtitle}>Sign in to your account</p>
        </div>
        {error && <div style={styles.errorBox}>{error}</div>}
        <input style={styles.input} placeholder="Email" type="email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input style={styles.input} placeholder="Password" type="password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
          onClick={handleSubmit} disabled={loading}>
          {loading ? "Signing in..." : "Sign In"}
        </button>
        <p style={styles.switchText}>
          Don't have an account?{" "}
          <span style={styles.switchLink} onClick={onSwitch}>Sign Up</span>
        </p>
      </div>
    </div>
  );
};

const TodoPage = () => {
  const { token, user, logout } = useAuth();
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    try {
      const data = await apiCall("/todos", "GET", null, token);
      setTodos(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addTodo = async () => {
    if (!newTodo.trim()) return;
    try {
      const todo = await apiCall("/todos", "POST", { text: newTodo }, token);
      setTodos([todo, ...todos]);
      setNewTodo("");
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTodo = async (id) => {
    try {
      const updated = await apiCall(`/todos/${id}`, "PUT", null, token);
      setTodos(todos.map((t) => (t._id === id ? updated : t)));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteTodo = async (id) => {
    try {
      await apiCall(`/todos/${id}`, "DELETE", null, token);
      setTodos(todos.filter((t) => t._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const filteredTodos = todos.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  const completedCount = todos.filter((t) => t.completed).length;

  return (
    <div style={styles.pageContainer}>
      <div style={styles.todoCard}>
        <div style={styles.todoHeader}>
          <div>
            <h1 style={styles.todoTitle}>My Tasks</h1>
            <p style={styles.todoSubtitle}>
              Hey {user?.username} 👋 — {completedCount}/{todos.length} completed
            </p>
          </div>
          <button style={styles.logoutBtn} onClick={logout}>Logout</button>
        </div>
        <div style={styles.addRow}>
          <input style={styles.addInput} placeholder="What needs to be done?"
            value={newTodo} onChange={(e) => setNewTodo(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTodo()} />
          <button style={styles.addBtn} onClick={addTodo}>Add</button>
        </div>
        <div style={styles.filterRow}>
          {["all", "active", "completed"].map((f) => (
            <button key={f}
              style={{ ...styles.filterBtn, ...(filter === f ? styles.filterBtnActive : {}) }}
              onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        {loading ? (
          <p style={styles.emptyText}>Loading your tasks...</p>
        ) : filteredTodos.length === 0 ? (
          <p style={styles.emptyText}>
            {filter === "all" ? "No tasks yet. Add one above!" : `No ${filter} tasks.`}
          </p>
        ) : (
          <div style={styles.todoList}>
            {filteredTodos.map((todo) => (
              <div key={todo._id} style={styles.todoItem}>
                <div style={{ ...styles.checkbox, ...(todo.completed ? styles.checkboxDone : {}) }}
                  onClick={() => toggleTodo(todo._id)}>
                  {todo.completed && "✓"}
                </div>
                <span style={{ ...styles.todoText, ...(todo.completed ? styles.todoTextDone : {}) }}>
                  {todo.text}
                </span>
                <button style={styles.deleteBtn} onClick={() => deleteTodo(todo._id)}>✕</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const AppContent = () => {
  const { token } = useAuth();
  const [showLogin, setShowLogin] = useState(true);
  if (token) return <TodoPage />;
  if (showLogin) return <LoginPage onSwitch={() => setShowLogin(false)} />;
  return <RegisterPage onSwitch={() => setShowLogin(true)} />;
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = {
  authContainer: { minHeight: "100vh", background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", padding: "20px" },
  authCard: { background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "24px", padding: "40px", width: "100%", maxWidth: "400px", boxShadow: "0 25px 50px rgba(0,0,0,0.4)" },
  authHeader: { textAlign: "center", marginBottom: "32px" },
  logo: { width: "60px", height: "60px", background: "linear-gradient(135deg, #667eea, #764ba2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", color: "white", margin: "0 auto 16px", fontWeight: "bold" },
  authTitle: { color: "white", fontSize: "28px", margin: "0 0 8px", fontWeight: "700" },
  authSubtitle: { color: "rgba(255,255,255,0.5)", margin: 0 },
  errorBox: { background: "rgba(255,80,80,0.15)", border: "1px solid rgba(255,80,80,0.3)", borderRadius: "10px", padding: "12px", color: "#ff8080", marginBottom: "16px", fontSize: "14px" },
  input: { width: "100%", padding: "14px 16px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "white", fontSize: "15px", marginBottom: "12px", outline: "none", boxSizing: "border-box" },
  btn: { width: "100%", padding: "14px", background: "linear-gradient(135deg, #667eea, #764ba2)", border: "none", borderRadius: "12px", color: "white", fontSize: "16px", fontWeight: "600", cursor: "pointer", marginTop: "8px" },
  switchText: { color: "rgba(255,255,255,0.5)", textAlign: "center", marginTop: "20px", fontSize: "14px" },
  switchLink: { color: "#a78bfa", cursor: "pointer", fontWeight: "600" },
  pageContainer: { minHeight: "100vh", background: "linear-gradient(135deg, #0f0c29, #302b63, #24243e)", display: "flex", alignItems: "flex-start", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif", padding: "40px 20px" },
  todoCard: { background: "rgba(255,255,255,0.05)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "24px", padding: "32px", width: "100%", maxWidth: "560px", boxShadow: "0 25px 50px rgba(0,0,0,0.4)" },
  todoHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "28px" },
  todoTitle: { color: "white", fontSize: "32px", margin: "0 0 6px", fontWeight: "700" },
  todoSubtitle: { color: "rgba(255,255,255,0.4)", margin: 0, fontSize: "14px" },
  logoutBtn: { background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", color: "rgba(255,255,255,0.6)", padding: "8px 16px", cursor: "pointer", fontSize: "14px" },
  addRow: { display: "flex", gap: "10px", marginBottom: "20px" },
  addInput: { flex: 1, padding: "13px 16px", background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "white", fontSize: "15px", outline: "none" },
  addBtn: { padding: "13px 22px", background: "linear-gradient(135deg, #667eea, #764ba2)", border: "none", borderRadius: "12px", color: "white", fontWeight: "600", cursor: "pointer", fontSize: "15px" },
  filterRow: { display: "flex", gap: "8px", marginBottom: "20px" },
  filterBtn: { padding: "8px 16px", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "20px", color: "rgba(255,255,255,0.4)", cursor: "pointer", fontSize: "13px" },
  filterBtnActive: { background: "rgba(102,126,234,0.2)", border: "1px solid rgba(102,126,234,0.5)", color: "#a78bfa" },
  todoList: { display: "flex", flexDirection: "column", gap: "10px" },
  todoItem: { display: "flex", alignItems: "center", gap: "14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "14px", padding: "14px 16px" },
  checkbox: { width: "22px", height: "22px", minWidth: "22px", border: "2px solid rgba(255,255,255,0.2)", borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", color: "white" },
  checkboxDone: { background: "linear-gradient(135deg, #667eea, #764ba2)", border: "none" },
  todoText: { flex: 1, color: "white", fontSize: "15px" },
  todoTextDone: { textDecoration: "line-through", color: "rgba(255,255,255,0.3)" },
  deleteBtn: { background: "transparent", border: "none", color: "rgba(255,255,255,0.2)", cursor: "pointer", fontSize: "16px", padding: "4px" },
  emptyText: { color: "rgba(255,255,255,0.3)", textAlign: "center", padding: "40px 0", fontSize: "15px" },
};