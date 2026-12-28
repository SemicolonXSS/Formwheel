import {initializeApp,cert,deleteApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {getAuth} from 'firebase-admin/auth';
import {syncRapidQueue} from '../rapid-server/queue.mjs';
const serviceAccount=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT||'{}');
if(serviceAccount.project_id!=='formwheel')throw Error('Incorrect Firebase project');
const app=initializeApp({credential:cert(serviceAccount),databaseURL:'https://formwheel-default-rtdb.firebaseio.com'});
try{await syncRapidQueue(getDatabase(app),getAuth(app))}finally{await deleteApp(app)}
