import { ka } from './i18n/ka';
import './ui/styles.css';

const title = document.querySelector('#title');
if (!title) throw new Error('index.html is missing the #title element');

title.textContent = ka.title;
