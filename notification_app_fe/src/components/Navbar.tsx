import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";

const Navbar: React.FC = () => {
  const router = useRouter();

  return (
    <nav className="navbar">
      {/* bell icon using unicode - couldn't get the icon lib working properly */}
      <span style={{ fontSize: 18 }}>🔔</span>
      <span className="navbar-title">Campus Notification Platform</span>

      <div className="navbar-links">
        <Link href="/">
          <button className={`nav-btn ${router.pathname === "/" ? "active" : ""}`}>
            <span>📋</span>
            <span>All Notifications</span>
          </button>
        </Link>

        <Link href="/priority">
          <button className={`nav-btn ${router.pathname === "/priority" ? "active" : ""}`}>
            <span>⭐</span>
            <span>Priority Inbox</span>
          </button>
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
