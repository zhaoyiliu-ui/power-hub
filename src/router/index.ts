import { createRouter, createWebHistory } from 'vue-router'
import routes from "@/router/basicRouteMap.ts";
import useAuthStore  from '@/stores/auth.ts'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
// 路由守卫
router.beforeEach((to) => {
  const authStore=useAuthStore()
  const isLogin = authStore.token

  if(!isLogin){
    //   1.未登录状态下，访问其他页面->登录页
    if(to.path!=='/login'){
       return '/login'
    }else{//   2.未登录状态下，访问登录页面->放行
      return
    }
  }else{
    //   3.登录状态下，访问登录页面->主页
    if(to.path==='/login'){
      return
    }else if(to.meta?.needAuth && !authStore.roles.some((role:string) => (to.meta.needAuth as string[]).includes(role))){//5.访问当前用户未授权的页面->主页
      return
    }else {//   4.登录状态下，访问其他页面->放行
      return
    }
  }
})
export default router
