import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Discover } from './Discover'
import { Landing } from './Landing'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/discover/c/:category" element={<Discover />} />
        <Route path="/discover/tag/:tag" element={<Discover />} />
        <Route path="/discover/:slug" element={<Discover />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </BrowserRouter>
  )
}
