import { useLocation, Link } from "react-router-dom";
import "./Nav.css"; // 可以简单加一些样式

const Nav = () => {
    const location = useLocation();
    const linkList = [
        { to: "/", label: "Home" },
        { to: "/button", label: "Button" },
        { to: "/label", label: "Label" },
        { to: "/bg", label: "Background" },
        { to: "/link", label: "Link" },
    ];
    return (
        <nav className="nav">
            {linkList.map((link) =>
                location.pathname === link.to ? (
                    <Link key={link.to} to={link.to} className="active">
                        <div className="active">{link.label}</div>
                    </Link>
                ) : (
                    <Link key={link.to} to={link.to}>
                        {link.label}
                    </Link>
                )
            )}
        </nav>
    );
};

export default Nav;
