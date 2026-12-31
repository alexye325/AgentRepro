import {verify} from './src/verify.js'
console.log(JSON.stringify(verify(process.argv[2],process.argv[3]),null,2))
