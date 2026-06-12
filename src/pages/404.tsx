import { history } from 'umi';
import { Button, Result } from 'antd';
import { PageContainer } from '@ant-design/pro-components';

export default function NotFoundPage() {
  return (
    <PageContainer className="uc-page-container" title={false}>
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
    </PageContainer>
  );
}
