import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  description?: string;
  extra?: ReactNode;
};

export default function PageHeader({ title, description, extra }: PageHeaderProps) {
  return (
    <div className="uc-page-title" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {extra}
    </div>
  );
}
