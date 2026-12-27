import {initializeApp,cert,deleteApp} from 'firebase-admin/app';
import {getDatabase} from 'firebase-admin/database';
import {syncPredictRanked} from './predict-ranked-worker.mjs';

const secret=process.env.FIREBASE_SERVICE_ACCOUNT;
if(!secret)throw Error('Missing existing Formwheel service account');
const serviceAccount=JSON.parse(secret);
if(serviceAccount.project_id!=='formwheel')throw Error('Incorrect Firebase project');
const app=initializeApp({credential:cert(serviceAccount),databaseURL:'https://formwheel-default-rtdb.firebaseio.com'});
try{await syncPredictRanked(getDatabase(app))}finally{await deleteApp(app)}
