
const ImageKit = require("@imagekit/nodejs")
const imagekit = new ImageKit({
    privateKey:"private_7/sVzSOOGcZBd0bph8UHiuhK5pc=",
    // publicKey:process.env.IMAGEKIT_PUBLIC_KEY,
    // urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
})
async function upload(buffer){
    // console.log(buffer)
    const result = await imagekit.files.upload({
        file:buffer.toString("base64"),
        fileName:"image.jpg"
    })
    return(result);

}
module.exports = upload;