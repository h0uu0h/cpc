import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ButtonContainer from "./components/Buttons/ButtonContainer";
import BgContainer from "./components/Backgrounds/BgContainer";
import LinkContainer from "./components/Links/LinkContainer";
import Nav from "./components/Nav";


function App() {
    return (
        <Router basename="/cpc">
          <div className="container">
            <Nav />
            <Routes>
              <Route path="/button" element={<ButtonContainer />} />
              <Route path="/bg" element={<BgContainer />} />
              <Route path="/link" element={<LinkContainer />} />
            </Routes>
          </div>
        </Router>
    );
}

export default App;
