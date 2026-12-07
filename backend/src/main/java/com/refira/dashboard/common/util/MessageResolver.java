package com.refira.dashboard.common.util;

import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class MessageResolver {

    private static final Locale DEFAULT_LOCALE = Locale.forLanguageTag("ar");
    private final MessageSource messageSource;

    public MessageResolver(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    public String get(String key, Object... args) {
        Locale locale = LocaleContextHolder.getLocale();
        if (locale == null) {
            locale = DEFAULT_LOCALE;
        }
        return messageSource.getMessage(key, args, key, locale);
    }

    public String get(String key, Locale locale, Object... args) {
        return messageSource.getMessage(key, args, key, locale != null ? locale : DEFAULT_LOCALE);
    }
}
