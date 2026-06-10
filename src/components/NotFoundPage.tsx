import { history } from '@umijs/max';
import { Button, Result } from 'antd';

export default function NotFoundPage() {
  return (
    <div className="uc-page">
      <Result
        status="404"
        title="页面未找到"
        subTitle="访问的页面不存在或已被移除"
        extra={
          <Button type="primary" onClick={() => history.push('/dashboard')}>
            返回工作台
          </Button>
        }
      />
    </div>
  );
}
