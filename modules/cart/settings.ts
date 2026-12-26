import { linkTo, localizedText, type ItemDefinition } from "@/builder/store/item-definition";
import { schemeOptions } from "@/builder/store/options";
import { Cart, type CartProps } from "./component";

const yesNo = [{ label: { en: "Yes", fr: "Oui" }, value: "yes" }, { label: { en: "No", fr: "Non" }, value: "no" }];

export const cart: ItemDefinition<CartProps> = {
  label: { en: "Cart", fr: "Panier" },
  component: Cart,
  template: "content/templates/cart.json",
  required: true,
  content: {
    showNote: { type: "radio", label: { en: "Note under the total", fr: "Note sous le total" }, options: yesNo },
    note: localizedText({ label: { en: "The note", fr: "Texte de la note" } }),
    showEmail: {
      type: "radio",
      label: { en: "Order by email", fr: "Commande par courriel" },
      options: yesNo,
      note: { en: "Shows only when the store has an email address, in Store settings. A shopper can change the email before sending it, so check the prices before you confirm an order.", fr: "Visible seulement si la boutique a une adresse courriel, dans les Réglages de la boutique. Un client peut modifier le courriel avant de l’envoyer : vérifiez les prix avant de confirmer une commande." },
    },
    emptyText: localizedText({ label: { en: "Text of an empty cart", fr: "Texte d’un panier vide" } }),
    emptyLabel: localizedText({ label: { en: "Link of an empty cart", fr: "Lien d’un panier vide" } }),
    emptyLink: linkTo({ label: { en: "Where that link goes", fr: "Destination de ce lien" } }),
  },
  style: { scheme: { type: "radio", label: { en: "Colours", fr: "Couleurs" }, options: schemeOptions } },
  sharedStyles: { align: false },
  parts: {
    title: { en: "Title", fr: "Titre" }, line: { en: "One product", fr: "Un produit" }, totals: { en: "Totals", fr: "Totaux" },
    note: { en: "Note", fr: "Note" }, button: { en: "Button", fr: "Bouton" },
  },
  drawsTitle: true,
  defaults: {
    emptyText: { en: "Your cart is empty.", fr: "Votre panier est vide." },
    emptyLabel: { en: "Continue shopping", fr: "Poursuivre vos achats" },
    emptyLink: { kind: "page", pageId: "home" },
    note: { en: "Online checkout is coming soon. Email us to order.", fr: "Le paiement en ligne arrive bientôt. Écrivez-nous pour commander." },
    showNote: "yes",
    showEmail: "yes",
    style: { scheme: "plain" },
  },
};
