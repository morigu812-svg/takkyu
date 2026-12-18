import {randomBytes,pbkdf2Sync} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const password=process.env.RANK_ADMIN_PASSWORD;
if(!password){writeFileSync('games/table-tennis/rank-verifier.json','{}');process.exit(0)}
const salt=randomBytes(16).toString('hex');
const verifier=pbkdf2Sync(password,salt,600000,32,'sha256').toString('hex');
writeFileSync('games/table-tennis/rank-verifier.json',JSON.stringify({salt,verifier}));

