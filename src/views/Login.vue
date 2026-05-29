<script setup lang="ts">
import logo from '@/assets/logo.png'
import {reactive, ref} from 'vue'
import type {FormInstance, FormRules} from "element-plus";
import useAuthStore from "@/stores/auth.ts"
import {useRouter} from "vue-router";
// 定义登录表单的类型--双向数据绑定
const loginForm = reactive<RuleForm>({
  username: '',
  password: ''
})
// 定义登录表单的验证规则--泛型
interface RuleForm {
  username: string
  password: string
}
const ruleFormRef=ref<FormInstance>()
// 登录表单的验证规则
const loginRules=reactive<FormRules< RuleForm>>({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 4, max: 8, message: '长度在4 到 8 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 10, message: '长度在 6 到 10 个字符', trigger: 'blur' }
  ]
})
const authStore=useAuthStore()
const router=useRouter()
function submitForm(ruleFormRef: FormInstance) {
  ruleFormRef.validate(async valid => {
    if (valid) {
      // 登录成功
      console.log('login.vue loginForm',loginForm)
      await  authStore.login(loginForm)
      router.push('/')
    } else {
      // 登录失败
      alert('登录失败')
    }
  })
}
</script>

<template>
<div class="bg">
  <div class="login">
    <div class="logo">
      <img :src="logo" alt="" width="70px"/>
      <p class="ml20">动力港能源管理平台</p>
    </div>
    <el-form :model="loginForm" :rules="loginRules" ref="ruleFormRef">
      <el-form-item prop="username">
        <el-input placeholder="请输入用户名" prefix-icon="User" v-model="loginForm.username" ></el-input>
      </el-form-item>
      <el-form-item prop="password">
        <el-input placeholder="请输入密码" type="password" prefix-icon="Lock"
        v-model="loginForm.password"></el-input>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="submitForm(ruleFormRef as FormInstance)" style="width: 100%">登录</el-button>
      </el-form-item>
    </el-form>
  </div>
</div>
</template>

<style scoped lang="less">
  .bg {
    background: url("@/assets/bg.png") no-repeat;
    background-size: cover;
    width: 100%;
    height: 100vh;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg, rgba(34, 136, 255, 0.06) 0%, rgba(102, 126, 234, 0.03) 100%);
    }

    .login {
      width: 460px;
      padding: 48px 44px;
      border-radius: 16px;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 40px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06);
      position: relative;
      z-index: 1;

      .logo {
        margin-bottom: 36px;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: center;
        gap: 12px;

        p {
          font-size: 1.8em;
          color: #0e3594;
          font-weight: 700;
          letter-spacing: 1px;
        }
      }

      :deep(.el-input__wrapper) {
        box-shadow: 0 1px 0 0 var(--el-input-border-color) inset;
      }

      :deep(.el-button--primary) {
        height: 44px;
        font-size: 16px;
        letter-spacing: 2px;
        border-radius: 8px;
      }
    }
  }
</style>