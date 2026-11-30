import mongoose from "mongoose";
const {ObjectId}=mongoose.Schema.Types

const carSchema=new mongoose.Schema({
    owner:{type:ObjectId,ref:"User"},
    brand:{type:String,required:true},
    model:{type:String,required:true},
    year:{type:Number,required:true},
    category:{type:String,required:true},
    seating_capacity:{type:Number,required:true},
    fuel_type:{type:String,required:true},
    pricePerDay:{type:Number,required:true},
    transmission:{type:String,required:true},
    image:{type:String,required:true},
    location:{type:String,required:true},
    description:{type:String,required:true},
    isAvailable:{type:Boolean,default:true},
    reservationVersion:{type:Number,default:0}
},
{
    timestamps:true
})

carSchema.index({ owner: 1 });
carSchema.index({ isAvailable: 1, location: 1, category: 1 });

const Car = mongoose.models.Car || mongoose.model("Car", carSchema);
export default Car;