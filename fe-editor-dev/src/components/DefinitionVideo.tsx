import Subtitle from './common/Subttile';
import Title from './common/Title';
import Button from './system/Button/Button';
import Image from 'next/image';

interface IDefinitionVideoProps {
  title: string;
  subtitle: string;
  videoUrl: string;
  labelBtn?: string;
  className?: string;
  onClick?: () => void;
}

export default function DefinitionVideo(props: IDefinitionVideoProps) {
  return (
    <div className='max-w-200 mx-auto flex flex-col items-center gap-10'>
      <div className='rounded-4xl border border-(--border-neutral-medium) overflow-hidden w-full bg-(--background-video-placeholder)'>
        <Image
          src={props.videoUrl}
          alt='video'
          className='w-full'
          width={800}
          height={450}
          style={{ objectFit: 'cover' }}
        />
      </div>
      {(props.title || props.subtitle) && (
        <div className='flex flex-col gap-5 text-center max-w-150'>
          {props.title && <Title size='lg'>{props.title}</Title>}
          {props.subtitle && <Subtitle>{props.subtitle}</Subtitle>}
        </div>
      )}
      {props.labelBtn && (
        <Button variant='fill' color='primary' size='large' onPress={props.onClick}>
          {props.labelBtn}
        </Button>
      )}
    </div>
  );
}
