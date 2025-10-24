import { LoginPanel } from "miaoda-auth-react";

const login_config = {
  title: '知识付费咨询平台',
  desc: '登录以享受更多服务',
  privacyPolicyUrl: import.meta.env.VITE_PRIVACY_POLICY_URL,
  userPolicyUrl: import.meta.env.VITE_USER_POLICY_URL,
  showPolicy: import.meta.env.VITE_SHOW_POLICY,
  policyPrefix: import.meta.env.VITE_POLICY_PREFIX,
  loginType: import.meta.env.VITE_LOGIN_TYPE
};

export default function Login() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <LoginPanel {...login_config} />
    </div>
  );
}
