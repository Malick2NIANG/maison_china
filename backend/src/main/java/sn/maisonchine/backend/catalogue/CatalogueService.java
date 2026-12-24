package sn.maisonchine.backend.catalogue;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CatalogueVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CategorieArbre;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CategorieSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.CategorieVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.DomaineArbre;
import sn.maisonchine.backend.catalogue.CatalogueDtos.DomaineSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.DomaineVue;
import sn.maisonchine.backend.catalogue.CatalogueDtos.ProduitSaisie;
import sn.maisonchine.backend.catalogue.CatalogueDtos.ProduitVue;
import sn.maisonchine.backend.commun.ConflitException;
import sn.maisonchine.backend.commun.Page;
import sn.maisonchine.backend.commun.RessourceIntrouvableException;
import sn.maisonchine.backend.commun.UtilisateurCourant;

/**
 * Catalogue dynamique. Regle de visibilite (calculee a la lecture, jamais
 * recopiee sur les enfants) : un element n'est visible des clients que si lui
 * ET tous ses parents sont ACTIF. Masquer un domaine masque donc d'un coup ses
 * categories et produits, et le reactiver les fait revenir exactement comme
 * avant, sans avoir touche a une seule ligne enfant.
 *
 * La Gerante voit tout (ACTIF + INACTIF, et ARCHIVE sur demande) ; tous les
 * autres (clients, autres roles) ne voient que le visible.
 */
@Service
public class CatalogueService {

    private static final Set<StatutCatalogue> VISIBLE = EnumSet.of(StatutCatalogue.ACTIF);
    private static final Set<StatutCatalogue> GESTION = EnumSet.of(StatutCatalogue.ACTIF, StatutCatalogue.INACTIF);
    private static final Set<StatutCatalogue> TOUS = EnumSet.allOf(StatutCatalogue.class);
    static final int TAILLE_MAX = 100;

    private final DomaineRepository domaines;
    private final CategorieRepository categories;
    private final ProduitRepository produits;

    public CatalogueService(DomaineRepository domaines, CategorieRepository categories, ProduitRepository produits) {
        this.domaines = domaines;
        this.categories = categories;
        this.produits = produits;
    }

    /** Statuts listes pour l'appelant : visible seulement, sauf pour la Gerante. */
    private static Set<StatutCatalogue> statutsListes(boolean inclureArchives) {
        if (!UtilisateurCourant.estGerant()) {
            return VISIBLE;
        }
        return inclureArchives ? TOUS : GESTION;
    }

    // --- Lecture ----------------------------------------------------------------

    @Transactional(readOnly = true)
    public CatalogueVue arbre() {
        Map<Long, Long> nombres = produits.compterActifsParCategorie().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        Map<Long, List<CategorieArbre>> parDomaine = categories.rechercher(VISIBLE, VISIBLE, null).stream()
                .collect(Collectors.groupingBy(c -> c.getDomaine().getId(), java.util.LinkedHashMap::new,
                        Collectors.mapping(c -> new CategorieArbre(c.getId(), c.getNom(), c.getDescription(),
                                nombres.getOrDefault(c.getId(), 0L)), Collectors.toList())));
        return new CatalogueVue(domaines.findByStatutInOrderByPositionAscNomAsc(VISIBLE).stream()
                .map(d -> new DomaineArbre(d.getId(), d.getNom(), d.getDescription(),
                        parDomaine.getOrDefault(d.getId(), List.of())))
                .toList());
    }

    @Transactional(readOnly = true)
    public List<DomaineVue> listerDomaines(boolean inclureArchives) {
        return domaines.findByStatutInOrderByPositionAscNomAsc(statutsListes(inclureArchives)).stream()
                .map(DomaineVue::de).toList();
    }

    @Transactional(readOnly = true)
    public DomaineVue lireDomaine(Long id) {
        Domaine d = domaine(id);
        if (!UtilisateurCourant.estGerant() && !d.estVisible()) {
            throw introuvable("Domaine");
        }
        return DomaineVue.de(d);
    }

    @Transactional(readOnly = true)
    public List<CategorieVue> listerCategories(Long domaineId, boolean inclureArchives) {
        Set<StatutCatalogue> statuts = statutsListes(inclureArchives);
        // Gerante : on ne filtre pas sur le statut du domaine (elle doit voir les
        // categories d'un domaine inactif pour preparer sa reouverture).
        Set<StatutCatalogue> statutsDomaine = UtilisateurCourant.estGerant() ? TOUS : VISIBLE;
        return categories.rechercher(statuts, statutsDomaine, domaineId).stream().map(CategorieVue::de).toList();
    }

    @Transactional(readOnly = true)
    public CategorieVue lireCategorie(Long id) {
        Categorie c = categorie(id);
        if (!UtilisateurCourant.estGerant() && !c.estVisible()) {
            throw introuvable("Catégorie");
        }
        return CategorieVue.de(c);
    }

    public record FiltreProduits(String q, Long domaineId, Long categorieId, Long prixMin, Long prixMax,
                                 Boolean disponible, boolean inclureArchives, String tri, int page, int taille) {
    }

    @Transactional(readOnly = true)
    public Page<ProduitVue> rechercherProduits(FiltreProduits f) {
        boolean gerant = UtilisateurCourant.estGerant();
        Set<StatutCatalogue> statuts = statutsListes(f.inclureArchives());
        Specification<Produit> spec = (root, query, cb) -> {
            Join<Produit, Categorie> c = root.join("categorie");
            Join<Categorie, Domaine> d = c.join("domaine");
            List<Predicate> p = new ArrayList<>();
            p.add(root.get("statut").in(statuts));
            if (!gerant) {
                p.add(cb.equal(c.get("statut"), StatutCatalogue.ACTIF));
                p.add(cb.equal(d.get("statut"), StatutCatalogue.ACTIF));
            }
            if (f.domaineId() != null) p.add(cb.equal(d.get("id"), f.domaineId()));
            if (f.categorieId() != null) p.add(cb.equal(c.get("id"), f.categorieId()));
            if (f.prixMin() != null) p.add(cb.ge(root.get("prix"), f.prixMin()));
            if (f.prixMax() != null) p.add(cb.le(root.get("prix"), f.prixMax()));
            if (f.disponible() != null) p.add(cb.equal(root.get("disponible"), f.disponible()));
            if (f.q() != null && !f.q().isBlank()) {
                String motif = "%" + f.q().trim().toLowerCase().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                p.add(cb.or(cb.like(cb.lower(root.get("nom")), motif, '\\'),
                        cb.like(cb.lower(root.get("description")), motif, '\\')));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
        Sort tri = switch (f.tri() == null ? "" : f.tri()) {
            case "prix_asc" -> Sort.by("prix").ascending();
            case "prix_desc" -> Sort.by("prix").descending();
            case "recent" -> Sort.by("creeLe").descending();
            case "nom" -> Sort.by("nom").ascending();
            default -> Sort.by("position").ascending().and(Sort.by("nom").ascending());
        };
        int taille = Math.min(Math.max(f.taille(), 1), TAILLE_MAX);
        var resultat = produits.findAll(spec, PageRequest.of(Math.max(f.page(), 0), taille, tri.and(Sort.by("id"))));
        return Page.de(resultat, ProduitVue::de);
    }

    @Transactional(readOnly = true)
    public ProduitVue lireProduit(Long id) {
        Produit p = produit(id);
        if (!UtilisateurCourant.estGerant() && !p.estVisible()) {
            throw introuvable("Produit");
        }
        return ProduitVue.de(p);
    }

    // --- Ecriture (Gerante) -----------------------------------------------------

    @Transactional
    public DomaineVue creerDomaine(DomaineSaisie s) {
        String nom = s.nom().trim();
        if (domaines.existsByNom(nom)) {
            throw nomPris("Un domaine");
        }
        Domaine d = new Domaine();
        remplir(d, nom, s.description(), s.position());
        return DomaineVue.de(domaines.saveAndFlush(d));
    }

    @Transactional
    public DomaineVue modifierDomaine(Long id, DomaineSaisie s) {
        Domaine d = domaine(id);
        verifierVersion(d, s.version());
        String nom = s.nom().trim();
        if (domaines.existsByNomAndIdNot(nom, id)) {
            throw nomPris("Un domaine");
        }
        remplir(d, nom, s.description(), s.position());
        return DomaineVue.de(domaines.saveAndFlush(d));
    }

    @Transactional
    public DomaineVue changerStatutDomaine(Long id, StatutCatalogue statut) {
        Domaine d = domaine(id);
        d.setStatut(statut);
        return DomaineVue.de(domaines.saveAndFlush(d));
    }

    @Transactional
    public CategorieVue creerCategorie(CategorieSaisie s) {
        Domaine d = domaineOuvert(s.domaineId());
        String nom = s.nom().trim();
        if (categories.existsByDomaineIdAndNom(d.getId(), nom)) {
            throw nomPris("Une catégorie de ce domaine");
        }
        Categorie c = new Categorie();
        c.setDomaine(d);
        remplir(c, nom, s.description(), s.position());
        return CategorieVue.de(categories.saveAndFlush(c));
    }

    @Transactional
    public CategorieVue modifierCategorie(Long id, CategorieSaisie s) {
        Categorie c = categorie(id);
        verifierVersion(c, s.version());
        Domaine d = c.getDomaine().getId().equals(s.domaineId()) ? c.getDomaine() : domaineOuvert(s.domaineId());
        String nom = s.nom().trim();
        if (categories.existsByDomaineIdAndNomAndIdNot(d.getId(), nom, id)) {
            throw nomPris("Une catégorie de ce domaine");
        }
        c.setDomaine(d);
        remplir(c, nom, s.description(), s.position());
        return CategorieVue.de(categories.saveAndFlush(c));
    }

    @Transactional
    public CategorieVue changerStatutCategorie(Long id, StatutCatalogue statut) {
        Categorie c = categorie(id);
        if (statut != StatutCatalogue.ARCHIVE && c.getDomaine().getStatut() == StatutCatalogue.ARCHIVE) {
            throw parentArchive("son domaine");
        }
        c.setStatut(statut);
        return CategorieVue.de(categories.saveAndFlush(c));
    }

    @Transactional
    public ProduitVue creerProduit(ProduitSaisie s) {
        Produit p = new Produit();
        p.setCategorie(categorieOuverte(s.categorieId()));
        remplirProduit(p, s);
        return ProduitVue.de(produits.saveAndFlush(p));
    }

    @Transactional
    public ProduitVue modifierProduit(Long id, ProduitSaisie s) {
        Produit p = produit(id);
        verifierVersion(p, s.version());
        if (!p.getCategorie().getId().equals(s.categorieId())) {
            p.setCategorie(categorieOuverte(s.categorieId()));
        }
        remplirProduit(p, s);
        return ProduitVue.de(produits.saveAndFlush(p));
    }

    @Transactional
    public ProduitVue changerStatutProduit(Long id, StatutCatalogue statut) {
        Produit p = produit(id);
        if (statut != StatutCatalogue.ARCHIVE && p.getCategorie().estArchiveeOuDansArchive()) {
            throw parentArchive("sa catégorie ou son domaine");
        }
        p.setStatut(statut);
        return ProduitVue.de(produits.saveAndFlush(p));
    }

    @Transactional
    public ProduitVue changerDisponibilite(Long id, boolean disponible) {
        Produit p = produit(id);
        p.setDisponible(disponible);
        return ProduitVue.de(produits.saveAndFlush(p));
    }

    // --- Outils -----------------------------------------------------------------

    private static void remplir(ElementCatalogue e, String nom, String description, Integer position) {
        e.setNom(nom);
        e.setDescription(description == null || description.isBlank() ? null : description.trim());
        if (position != null) {
            e.setPosition(position);
        }
    }

    private static void remplirProduit(Produit p, ProduitSaisie s) {
        remplir(p, s.nom().trim(), s.description(), s.position());
        p.setPrix(s.prix());
        p.setPhotoUrl(s.photoUrl() == null || s.photoUrl().isBlank() ? null : s.photoUrl().trim());
        if (s.disponible() != null) {
            p.setDisponible(s.disponible());
        }
    }

    private static void verifierVersion(ElementCatalogue e, Long version) {
        if (version != null && version != e.getVersion()) {
            throw new ConflitException("VERSION_CONFLICT",
                    "Cette fiche a été modifiée entre-temps. Rechargez-la avant d'enregistrer.");
        }
    }

    private Domaine domaineOuvert(Long id) {
        Domaine d = domaine(id);
        if (d.getStatut() == StatutCatalogue.ARCHIVE) {
            throw new ConflitException("PARENT_ARCHIVE", "Ce domaine est archivé : restaurez-le avant d'y ranger une catégorie.");
        }
        return d;
    }

    private Categorie categorieOuverte(Long id) {
        Categorie c = categorie(id);
        if (c.estArchiveeOuDansArchive()) {
            throw new ConflitException("PARENT_ARCHIVE", "Cette catégorie (ou son domaine) est archivée : restaurez-la avant d'y ranger un produit.");
        }
        return c;
    }

    private Domaine domaine(Long id) {
        return domaines.findById(id).orElseThrow(() -> introuvable("Domaine"));
    }

    private Categorie categorie(Long id) {
        return categories.findById(id).orElseThrow(() -> introuvable("Catégorie"));
    }

    private Produit produit(Long id) {
        return produits.findById(id).orElseThrow(() -> introuvable("Produit"));
    }

    private static RessourceIntrouvableException introuvable(String quoi) {
        return new RessourceIntrouvableException(quoi + " introuvable");
    }

    private static ConflitException nomPris(String quoi) {
        return new ConflitException("NOM_DEJA_UTILISE",
                quoi + " porte déjà ce nom (y compris parmi les éléments archivés : restaurez-le plutôt).");
    }

    private static ConflitException parentArchive(String parent) {
        return new ConflitException("PARENT_ARCHIVE", "Restaurez d'abord " + parent + ", actuellement archivé.");
    }
}
