import fs from 'fs'
import path from 'path'
import multer from 'multer'

const uploadDir = path.resolve("./temp")
if(!fs.existsSync(uploadDir)){
  fs.mkdirSync(uploadDir, {recursive: true})
}
const storage = multer.diskStorage({
    destination(req, file, cb){
        cb(null,uploadDir)
    },
    filename(req, file,cb){
        cb(`${date.now}-${file.originalName}`)
    }
})
const fileFilter = (req, file, cb) => {
   if(file.minetype == "application/pdf" || 
   file.mimetype.startsWith("image/")) {
    cb(null, true)
   }else{
     cb(new Error("Only pdf and images are allowed"))
   }
}

export default multer({
    storage, fileFilter, limit : {
        fileSize: 20*1024*1024
    }
})