// src/components/Nav.tsx
import { NavLink } from 'react-router-dom';

const linkStyle: React.CSSProperties = {
    fontSize: 14,
    padding: '6px 10px',
    borderRadius: 999,
    textDecoration: 'none',
    color: '#4b5563',
};

const activeStyle: React.CSSProperties = {
    ...linkStyle,
    background: '#2563eb',
    color: '#ffffff',
};

export default function Nav() {
    return (
        <nav style={{ display: 'flex', gap: 8 }}>
            <NavLink
                to="/"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Dashboard
            </NavLink>
            <NavLink
                to="/exams"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Exams
            </NavLink>
            <NavLink
                to="/plan"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Plan
            </NavLink>
            <NavLink
                to="/tasks"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Tasks
            </NavLink>
            <NavLink
                to="/logs"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Logs
            </NavLink>
            <NavLink
                to="/report"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Report
            </NavLink>

            <NavLink
                to="/auth"
                style={({ isActive }) => (isActive ? activeStyle : linkStyle)}
            >
                Login
            </NavLink>
            
        </nav>
    );
}
