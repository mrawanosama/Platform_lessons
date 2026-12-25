import { createRoot } from 'react-dom/client';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/800.css';
import '../app/globals.css';
import App from '../components/App';

createRoot(document.getElementById('root')).render(<App />);
