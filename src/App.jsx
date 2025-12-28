import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ButtonContainer from "./components/Buttons/ButtonContainer";
import BgContainer from "./components/Backgrounds/BgContainer";
import Nav from "./components/Nav";


function App() {
    return (
        <Router basename="/">
          <div className="container">
            <Nav />
            <Routes>
              <Route path="/button" element={<ButtonContainer />} />
              <Route path="/bg" element={<BgContainer />} />
            </Routes>
          </div>
        </Router>
    );
}

export default App;
