import Footer from './components/Footer'
import Header from './components/Header'
import HomeBody from './components/HomeBody'
function App() {

  return (
    <div style={{display: "flex", flexDirection: "column"}}>
      <Header />
      <div style={{minHeight: "100vh"}}>
        <HomeBody />
      </div>
      <Footer />
    </div>
  )
}

export default App
