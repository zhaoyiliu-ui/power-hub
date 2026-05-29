import axios from "axios";
import type { AxiosInstance,InternalAxiosRequestConfig ,AxiosError,AxiosResponse} from "axios";
import {ElNotification} from "element-plus";
//实例
const service: AxiosInstance = axios.create({
    baseURL: '',
    timeout: 3000,
})
//拦截器
service.interceptors.request.use(
    (config:InternalAxiosRequestConfig) => {
        return config;
        },
    (error:AxiosError) => {
        ElNotification({
            title: 'Error',
            message: '请求错误'+error.message,
            type: 'error',
        })
        return Promise.reject(error);
    }
)
service.interceptors.response.use(
    (response:AxiosResponse) => {
        if (response.data.code !== 200){
            ElNotification({
                title: 'Error',
                message: response.data.message,
                type: 'error',
            })
        }
            console.log('axios.ts  response',response)
            return response.data;

    },
    (error:AxiosError) => {
        ElNotification({
            message: '响应错误'+error.message,
            type: 'error',
            title: 'Error',
        })
        return Promise.reject(error);
    }
)

//导出实例
export default service;