import {post} from "@/utils/https.ts";
//请求路径
enum Api {
    login = '/api/login',

}
interface LoginParams {
    username:string,
    password:string
}
function loginApi(data:LoginParams){
    return  post(Api.login,data)
}
export {
    loginApi
}