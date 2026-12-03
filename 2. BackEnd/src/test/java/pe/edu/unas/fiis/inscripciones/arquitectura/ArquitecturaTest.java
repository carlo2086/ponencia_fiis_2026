package pe.edu.unas.fiis.inscripciones.arquitectura;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/** Dirección de dependencias: el núcleo no conoce Spring, SQL ni la infraestructura. */
@AnalyzeClasses(packages = "pe.edu.unas.fiis.inscripciones", importOptions = ImportOption.DoNotIncludeTests.class)
class ArquitecturaTest {
    private static final String RAIZ = "pe.edu.unas.fiis.inscripciones";

    @ArchTest
    static final ArchRule dominioSinSpringNiSql = noClasses().that().resideInAPackage(RAIZ + ".domain..")
            .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "java.sql..", "javax.sql..",
                    "jakarta..", RAIZ + ".application..", RAIZ + ".infrastructure..", RAIZ + ".configuration..");

    @ArchTest
    static final ArchRule aplicacionSinSpringNiSql = noClasses().that().resideInAPackage(RAIZ + ".application..")
            .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "java.sql..", "javax.sql..",
                    "jakarta..", RAIZ + ".infrastructure..", RAIZ + ".configuration..");

    @ArchTest
    static final ArchRule infraestructuraNoDependeDeConfiguracion = noClasses()
            .that().resideInAPackage(RAIZ + ".infrastructure..")
            .should().dependOnClassesThat().resideInAPackage(RAIZ + ".configuration..");

    @ArchTest
    static final ArchRule webNoUsaPersistencia = noClasses().that().resideInAPackage(RAIZ + ".infrastructure.web..")
            .should().dependOnClassesThat().resideInAPackage(RAIZ + ".infrastructure.persistence..");
}
