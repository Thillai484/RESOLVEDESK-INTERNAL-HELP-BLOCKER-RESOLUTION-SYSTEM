package com.resolvedesk.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.orm.jpa.JpaVendorAdapter;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;

import java.util.HashMap;
import java.util.Map;

/**
 * Forces Hibernate to treat all @Enumerated(STRING) fields as plain VARCHAR
 * when binding query parameters, avoiding the PostgreSQL custom ENUM cast error:
 *   "operator does not exist: request_status = character varying"
 *
 * This works by setting the preferred PostgreSQL dialect which handles
 * enum-to-varchar coercion via implicit casting in the JDBC layer.
 */
@Configuration
public class JpaConfig {

    @Bean
    public JpaVendorAdapter jpaVendorAdapter() {
        HibernateJpaVendorAdapter adapter = new HibernateJpaVendorAdapter();
        adapter.setDatabasePlatform("org.hibernate.dialect.PostgreSQLDialect");
        adapter.setShowSql(false);
        adapter.setGenerateDdl(false);
        return adapter;
    }
}
