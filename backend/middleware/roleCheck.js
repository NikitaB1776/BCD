/**
 * Role-based Access Control Middleware
 */

/**
 * Authorize access based on user roles
 * @param  {...string} roles - Allowed roles
 */
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'Not authenticated'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: `User role '${req.user.role}' is not authorized to access this route`
            });
        }

        next();
    };
};

/**
 * Check if user is admin
 */
export const isAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            error: 'Not authenticated'
        });
    }

    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            error: 'Admin access required'
        });
    }

    next();
};

/**
 * Check if user is a doctor
 */
export const isDoctor = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            error: 'Not authenticated'
        });
    }

    if (!['doctor', 'admin', 'superadmin'].includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            error: 'Doctor access required'
        });
    }

    next();
};

/**
 * Check if user is a patient
 */
export const isPatient = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            error: 'Not authenticated'
        });
    }

    if (req.user.role !== 'patient') {
        return res.status(403).json({
            success: false,
            error: 'Patient access required'
        });
    }

    next();
};

/**
 * Check if user is patient or doctor (for shared routes)
 */
export const isPatientOrDoctor = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            error: 'Not authenticated'
        });
    }

    if (!['patient', 'doctor', 'admin', 'superadmin'].includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            error: 'Access denied'
        });
    }

    next();
};

/**
 * Check ownership or admin access
 */
export const ownerOrAdmin = (resourceUserIdField = 'userId') => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'Not authenticated'
            });
        }

        // Admins can access anything
        if (req.user.role === 'admin') {
            return next();
        }

        // Check if user owns the resource
        const resourceUserId = req.params[resourceUserIdField] ||
                               req.body[resourceUserIdField] ||
                               req.resource?.[resourceUserIdField];

        if (resourceUserId && resourceUserId.toString() === req.user._id.toString()) {
            return next();
        }

        return res.status(403).json({
            success: false,
            error: 'Not authorized to access this resource'
        });
    };
};

export default { authorize, isAdmin, isDoctor, isPatient, isPatientOrDoctor, ownerOrAdmin };
