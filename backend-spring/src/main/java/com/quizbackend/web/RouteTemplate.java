package com.quizbackend.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.servlet.HandlerMapping;

import java.util.regex.Pattern;

/**
 * The route TEMPLATE a request matched (for logs), never the raw URL: the URL carries quiz and session ids and a query string. Written the same
 * way the Node backend writes it ({@code /api/interview-sessions/:sessionId}, with {@code :name} for a path variable), so a log line from either
 * runtime reads the same. A request that matched no handler (a 404, a CORS preflight answered by the CORS filter) is {@code UNMATCHED}.
 */
public final class RouteTemplate {

    public static final String UNMATCHED = "UNMATCHED";

    private static final Pattern PATH_VARIABLE = Pattern.compile("\\{([^}/:]+)(?::[^}]*)?}");

    private RouteTemplate() {
    }

    public static String of(HttpServletRequest request) {
        Object pattern = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        // "/**" is Spring's catch-all static-resource handler, which answers every unknown path: not a route of this API.
        if (!(pattern instanceof String template) || template.isEmpty() || "/**".equals(template)) {
            return UNMATCHED;
        }
        return PATH_VARIABLE.matcher(template).replaceAll(":$1");
    }
}
