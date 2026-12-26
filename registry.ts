/**
 * The one file that tells the builder which modules and blocks this store has.
 * Add your own here. The key is saved in page files, so do not rename it later.
 */
import { addToCart } from "./blocks/add-to-cart/settings";
import { button } from "./blocks/button/settings";
import { cartLink } from "./blocks/cart-link/settings";
import { collectionCard } from "./blocks/collection-card/settings";
import { countrySwitcher } from "./blocks/country-switcher/settings";
import { divider } from "./blocks/divider/settings";
import { extraDetails } from "./blocks/extra-details/settings";
import { heading } from "./blocks/heading/settings";
import { icon } from "./blocks/icon/settings";
import { image } from "./blocks/image/settings";
import { languageSwitcher } from "./blocks/language-switcher/settings";
import { logo } from "./blocks/logo/settings";
import { menu } from "./blocks/menu/settings";
import { optionPicker } from "./blocks/option-picker/settings";
import { productDescription } from "./blocks/product-description/settings";
import { productImages } from "./blocks/product-images/settings";
import { productPrice } from "./blocks/product-price/settings";
import { productRating } from "./blocks/product-rating/settings";
import { productSku } from "./blocks/product-sku/settings";
import { productTitle } from "./blocks/product-title/settings";
import { quantity } from "./blocks/quantity/settings";
import { question } from "./blocks/question/settings";
import { search } from "./blocks/search/settings";
import { shippingRates } from "./blocks/shipping-rates/settings";
import { slide } from "./blocks/slide/settings";
import { socialLinks } from "./blocks/social-links/settings";
import { spacer } from "./blocks/spacer/settings";
import { testimonial } from "./blocks/testimonial/settings";
import { text } from "./blocks/text/settings";
import { video } from "./blocks/video/settings";
import { announcementBar } from "./modules/announcement-bar/settings";
import { cart } from "./modules/cart/settings";
import { collectionGrid } from "./modules/collection-grid/settings";
import { collectionList } from "./modules/collection-list/settings";
import { customSection } from "./modules/custom-section/settings";
import { faq } from "./modules/faq/settings";
import { featuredProducts } from "./modules/featured-products/settings";
import { footer } from "./modules/footer/settings";
import { gallery } from "./modules/gallery/settings";
import { header } from "./modules/header/settings";
import { hero } from "./modules/hero/settings";
import { imageWithText } from "./modules/image-with-text/settings";
import { multicolumn } from "./modules/multicolumn/settings";
import { notFoundMessage } from "./modules/not-found-message/settings";
import { productDetails } from "./modules/product-details/settings";
import { productReviews } from "./modules/product-reviews/settings";
import { relatedProducts } from "./modules/related-products/settings";
import { richText } from "./modules/rich-text/settings";
import { searchResults } from "./modules/search-results/settings";
import { slideshow } from "./modules/slideshow/settings";
import { testimonials } from "./modules/testimonials/settings";
import { videoSection } from "./modules/video-section/settings";

export const modules = {
  AnnouncementBar: announcementBar,
  Header: header,
  Hero: hero,
  ImageWithText: imageWithText,
  RichText: richText,
  Multicolumn: multicolumn,
  Faq: faq,
  Testimonials: testimonials,
  Slideshow: slideshow,
  Gallery: gallery,
  VideoSection: videoSection,
  CustomSection: customSection,
  FeaturedProducts: featuredProducts,
  CollectionList: collectionList,
  ProductDetails: productDetails,
  ProductReviews: productReviews,
  RelatedProducts: relatedProducts,
  CollectionGrid: collectionGrid,
  Cart: cart,
  SearchResults: searchResults,
  NotFoundMessage: notFoundMessage,
  Footer: footer,
};

export const blocks = {
  Heading: heading,
  Text: text,
  Button: button,
  Image: image,
  Icon: icon,
  Divider: divider,
  Spacer: spacer,
  ShippingRates: shippingRates,
  Question: question,
  Testimonial: testimonial,
  Slide: slide,
  Video: video,
  CollectionCard: collectionCard,
  ProductImages: productImages,
  ProductTitle: productTitle,
  ProductRating: productRating,
  ProductPrice: productPrice,
  OptionPicker: optionPicker,
  Quantity: quantity,
  AddToCart: addToCart,
  ProductDescription: productDescription,
  ExtraDetails: extraDetails,
  ProductSku: productSku,
  Logo: logo,
  Menu: menu,
  Search: search,
  LanguageSwitcher: languageSwitcher,
  CountrySwitcher: countrySwitcher,
  CartLink: cartLink,
  SocialLinks: socialLinks,
};
