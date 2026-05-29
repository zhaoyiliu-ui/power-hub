import {defineStore} from "pinia";
import {loginApi} from "@/api/user.ts";

function patchMenu(menu: any[]) {
  const hasChat = menu.some((m: any) => m.url === '/chat' || (m.children && m.children.some((c: any) => c.url === '/chat')))
  if (!hasChat) {
    menu.push({ name: 'AI 助手', url: '/chat', icon: 'ChatDotRound' })
  }
  return menu
}

const useAuthStore = defineStore('auth', {
    state: () => {
      const token = sessionStorage.getItem('token') || ''
      const menu = JSON.parse(sessionStorage.getItem('menu') || '[]')
      // 自动补充缺失的菜单项
      if (token && menu.length > 0) {
        const patched = patchMenu(menu)
        sessionStorage.setItem('menu', JSON.stringify(patched))
        return {
          token,
          roles: JSON.parse(sessionStorage.getItem('roles') || '[]'),
          menu: patched,
          username: sessionStorage.getItem('username') || '',
        }
      }
      return {
        token,
        roles: JSON.parse(sessionStorage.getItem('roles') || '[]'),
        menu,
        username: sessionStorage.getItem('username') || '',
      }
    },
  actions: {
      async login(params:{username:string,password:string}) {
          const res=await loginApi(params)
          console.log('auth.ts  res',res)
          try {
              //1.解构数据
              const {token,menu,user:{roles,username}}=res.data
              //2.更新状态
              this.token=token
              this.menu=menu
              this.username=username
              this.roles=roles
              //3.保存到本地会话
              sessionStorage.setItem('token',token)
              sessionStorage.setItem('menu',JSON.stringify(menu))
              sessionStorage.setItem('username',username)
              sessionStorage.setItem('roles',JSON.stringify(roles))
          } catch (error) {
              console.log('auth.ts  error', error)
          }

    },
      logout(){
          sessionStorage.clear();
          this.token=''
          this.menu=[]
          this.username=''
          this.roles=[]
      }
  }
})
export default useAuthStore;