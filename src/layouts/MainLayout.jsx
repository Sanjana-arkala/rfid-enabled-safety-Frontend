import Sidebar from "../components/Sidebar";
import LiveAlertToast from "../components/LiveAlertToast";
import ThemeToggle from "../components/ThemeToggle";

function MainLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <LiveAlertToast />


        <div className="page-scroll">{children}</div>
      </main>
    </div>
  );
}

const styles = {
  topBar: {
    position: "absolute",
    top: "18px",
    right: "34px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    zIndex: 9999,
  },
};

export default MainLayout;