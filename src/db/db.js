const mongoose = require('mongoose')
const dns = require("dns");
dns.setServers([
    '1.1.1.1',
    '8.8.8.1'
]);
require('dotenv').config()
async function connectDB(){
    try {
        await mongoose.connect(process.env.MONGO_URL_LINK)
        console.log('connected to the database')
    
    }
    catch(err){
        console.log('we got some problem in the database')
    }
}
module.exports = connectDB