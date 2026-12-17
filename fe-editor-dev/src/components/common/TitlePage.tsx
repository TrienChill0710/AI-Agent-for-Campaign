const TitlePage = ({ title }: { title: string }) => {
  return (
    <h1 className='t24-semibold leading-8 text-(--content-neutral-strong) tracking-tight'>
      {title}
    </h1>
  );
};

export default TitlePage;
