//二次封装axios
import service from "@/utils/axios.ts";
// 设置mock返回的数据格式
interface ResponseData{
    code:number,
    message:string,
    data:any
}
function get(url:string,params?:any):Promise<ResponseData>{
    return service.get(url,{params})
}
function post(url:string,data?:any):Promise<ResponseData>{
    return service.post(url,data)
}
function put(url:string,data?:any):Promise<ResponseData>{
    return service.put(url,data)
}
function del(url:string,params?:any):Promise<ResponseData>{
    return service.delete(url,{params})
}
export {get,post,put,del}