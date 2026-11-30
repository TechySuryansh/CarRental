import ImageKit from 'imagekit';

const { IMAGE_PUBLIC_KEY, IMAGE_PRIVATE_KEY, IMAGE_URL_ENDPOINT } = process.env;
const imageKit = IMAGE_PUBLIC_KEY && IMAGE_PRIVATE_KEY && IMAGE_URL_ENDPOINT
    ? new ImageKit({ publicKey: IMAGE_PUBLIC_KEY, privateKey: IMAGE_PRIVATE_KEY, urlEndpoint: IMAGE_URL_ENDPOINT })
    : null;
export default imageKit;
