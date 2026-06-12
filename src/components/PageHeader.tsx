import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  description?: string;
  extra?: ReactNode;
};

export default function PageHeader({ title, description, extra }: PageHeaderProps) {
  return (
    <div className="uc-page-title">
      <div>
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {extra}
    </div>
  );
}
