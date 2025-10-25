import Home from './pages/Home';
import AIChat from './pages/AIChat';
import Products from './pages/Products';
import CategoryProducts from './pages/CategoryProducts';
import ProductDetail from './pages/ProductDetail';
import OrderDetail from './pages/OrderDetail';
import MyOrders from './pages/MyOrders';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Publish from './pages/Publish';
import Profile from './pages/Profile';
import Conversations from './pages/Conversations';
import ConversationDetail from './pages/ConversationDetail';
import type { ReactNode } from 'react';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
}

const routes: RouteConfig[] = [
  {
    name: '首页',
    path: '/',
    element: <Home />
  },
  {
    name: 'AI问答',
    path: '/ai-chat',
    element: <AIChat />
  },
  {
    name: '全部服务',
    path: '/products',
    element: <Products />
  },
  {
    name: '发布',
    path: '/publish',
    element: <Publish />,
    visible: false
  },
  {
    name: '个人中心',
    path: '/profile',
    element: <Profile />,
    visible: false
  },
  {
    name: '我的对话',
    path: '/conversations',
    element: <Conversations />,
    visible: false
  },
  {
    name: '对话详情',
    path: '/conversation/:id',
    element: <ConversationDetail />,
    visible: false
  },
  {
    name: '分类商品',
    path: '/category/:slug',
    element: <CategoryProducts />,
    visible: false
  },
  {
    name: '商品详情',
    path: '/product/:skuCode',
    element: <ProductDetail />,
    visible: false
  },
  {
    name: '订单详情',
    path: '/order/:orderNo',
    element: <OrderDetail />,
    visible: false
  },
  {
    name: '我的订单',
    path: '/my-orders',
    element: <MyOrders />,
    visible: false
  },
  {
    name: '管理后台',
    path: '/admin',
    element: <Admin />,
    visible: false
  },
  {
    name: '登录',
    path: '/login',
    element: <Login />,
    visible: false
  }
];

export default routes;